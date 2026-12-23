import { t, lang } from '../i18n.js'
import { html, $, sheet, toast } from '../ui.js'
import { clock, ago, daysUntil, longDay } from '../day.js'
import { half, gap } from '../sky.js'
import { questionBlock, photoBlock, showPhotos, listen } from '../entry.js'
import { weather } from '../weather.js'
import { api } from '../backend.js'
import { editMeet, editPlace } from './settings.js'

export const MOODS = { happy: '😊', calm: '😌', love: '🥰', tired: '😴', busy: '🤯', sad: '😢', sick: '🤒', miss: '🫶' }
let seen = [null, null]

const person = (p, name, w, mine) => html`<div class="person">
  <p class="who">${name}</p>
  <p class="time" data-zone="${p?.zone ?? ''}">${p?.zone ? clock(p.zone) : '–:–'}</p>
  <p class="where">${p?.place ? html`${p.place}${w ? html` <b>${w.temp}°</b>` : ''}` : mine ? html`<button class="link" data-do="place">${t('add_place')}</button>` : t('no_place')}</p>
  ${mine ? html`<button class="mood" data-do="mood">${p.mood ? html`${MOODS[p.mood]} ${t(`m_${p.mood}`)}` : t('mood_ask')}</button>`
    : p?.mood ? html`<p class="mood" title="${ago(p.mood_at, lang)}">${MOODS[p.mood]} ${t(`m_${p.mood}`)}</p>` : ''}
</div>`

function draw({ home: h, name }) {
  const n = daysUntil(h.meet, h.today)
  const title = n === null || n < 0 ? t('meet_over') : n === 0 ? t('meet_today') : t('days', { n })
  return html`<section class="skies" style="--gap:${gap(n)}px">${half(h.me, seen[0], h.thoughts.got, 'left')}${half(h.partner, seen[1], h.thoughts.sent, 'right')}</section>
    <section class="people">${person(h.me, t('you'), seen[0], true)}${person(h.partner, name, seen[1], false)}</section>
    <section class="meet"><h1>${title}</h1><button class="link" data-do="meet">${n === null || n < 0 ? t('meet_set') : t('meet_on', { date: longDay(h.meet, lang) })}</button></section>
    <section class="think"><button class="main big" data-do="think">${t('think')}</button>
      ${h.thoughts.got_at ? html`<p class="hint">${t('thought', { name, ago: ago(h.thoughts.got_at, lang) })}</p>` : ''}</section>
    ${h.letters_new ? html`<a class="news" href="#/letters">${t('letters_new', { name })}</a>` : ''}
    <section><h2>${t('question')}</h2>${questionBlock(h.day, name)}</section>
    <section><h2>${t('photo')}</h2>${photoBlock(h.day, name)}</section>`
}

export function today(root, app) {
  const show = () => { root.innerHTML = String(draw(app)); showPhotos(root) }
  const look = async () => {
    const next = await Promise.all([weather(app.home.me), weather(app.home.partner)])
    if (JSON.stringify(next) !== JSON.stringify(seen)) { seen = next; if (root.isConnected && !app.typing()) show() }
  }
  show(); look()
  listen(root, { attempt: app.attempt, find: () => app.home.day, changed: e => { if (e.day === app.home.day.day) app.home.day = e; if (root.isConnected) show() } })
  root.addEventListener('click', ev => app.attempt(async () => {
    const b = ev.target.closest('[data-do]')
    if (b?.dataset.do === 'meet') { if (await editMeet(app)) await app.refresh() }
    if (b?.dataset.do === 'place') { if (await editPlace(app)) await app.refresh() }
    if (b?.dataset.do === 'mood') {
      const v = await sheet(html`<h2>${t('mood_ask')}</h2><div class="moods">${Object.entries(MOODS).map(([k, f]) => html`<button value="${k}" aria-pressed="${app.home.me.mood === k}"><span>${f}</span>${t(`m_${k}`)}</button>`)}</div><button class="quiet" value="none">${t('mood_none')}</button>`)
      if (v) { await api.saveMe({ mood: v === 'none' ? null : v }); await app.refresh() }
    }
    if (b?.dataset.do === 'think') {
      if (!await api.nudge()) return toast(t('think_wait'))
      toast(t('think_sent', { name: app.name }))
      navigator.vibrate?.(30)
      await fly(root)
      await app.refresh()
    }
  }))
  return { update: show, look, tick: () => { for (const el of root.querySelectorAll('[data-zone]')) if (el.dataset.zone) el.textContent = clock(el.dataset.zone) } }
}
// A star travels from your sky to the other one, where it stays for the day.
async function fly(root) {
  const skies = $('.skies', root)
  if (!skies || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  scrollTo({ top: 0, behavior: 'smooth' })
  const star = document.createElement('span')
  star.className = 'flying'
  skies.append(star)
  const w = skies.clientWidth
  await star.animate([
    { transform: `translate(${w * .2}px, 120px) scale(.4)`, opacity: 0 },
    { transform: `translate(${w * .45}px, 26px) scale(1.300)`, opacity: 1, offset: .5 },
    { transform: `translate(${w * .75}px, 56px) scale(.8)`, opacity: 1 },
  ], { duration: 1300, easing: 'cubic-bezier(.4,0,.3,1)' }).finished
  star.remove()
}
