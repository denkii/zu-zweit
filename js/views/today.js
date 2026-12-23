import { t, lang } from '../i18n.js'
import { html, $, sheet, toast, icons } from '../ui.js'
import { clock, ago, daysUntil, shortDay, longDay, closeness, together } from '../day.js'
import { questionBlock, photoBlock, showPhotos, listen } from '../entry.js'
import { settle, gsap, calm } from '../motion.js'
import { api } from '../backend.js'
import { editMeet, editPlace } from './settings.js'

export const MOODS = { happy: '😊', calm: '😌', love: '🥰', tired: '😴', busy: '🤯', sad: '😢', sick: '🤒', miss: '🫶' }
let danced = ''

const drop = (p, name, w, mine) => html`<div class="drop ${mine ? 'left' : 'right'}">
  <p class="who">${name}</p>
  <p class="time" data-zone="${p?.zone ?? ''}">${p?.zone ? clock(p.zone) : '–:–'}</p>
  ${p?.place ? html`<p class="where"><span>${p.place}</span>${w ? html`<b>${w.temp}°</b>` : ''}</p>` : mine ? html`<button class="where link" data-do="place">${t('add_place')}</button>` : html`<p class="where">${t('no_place')}</p>`}
  ${mine ? html`<button class="mood" data-do="mood" aria-label="${p.mood ? `${t('mood_ask')} ${t(`m_${p.mood}`)}` : t('mood_ask')}">${p.mood ? MOODS[p.mood] : '+'}</button>`
    : p?.mood ? html`<p class="mood" role="img" aria-label="${name}: ${t(`m_${p.mood}`)}, ${ago(p.mood_at, lang)}">${MOODS[p.mood]}</p>` : ''}
</div>`

const count = (n, meet) => n === null || n < 0 ? html`<h1 class="ask-day">${t('meet_over')}</h1><button class="soft" data-do="meet">${t('meet_set')}</button>`
  : n === 0 ? html`<h1 class="ask-day"><button data-do="dance">${t('meet_today')}</button></h1>`
  : html`<h1><span class="n" style="--w:${Math.round(180 + closeness(n) * 620)}">${n}</span><button class="link" data-do="meet" aria-label="${n} ${t('until', { n, date: longDay(meet, lang) })}">${t('until', { n, date: shortDay(meet, lang) })}</button></h1>`
const status = ({ home: h, name, peer }) => peer ? html`<b>${t('here', { name })}</b>` : h.thoughts.got_at ? t('thought', { name, ago: ago(h.thoughts.got_at, lang) }) : ''
export function feast(home) {
  const x = together(home.since, home.today)
  if (!x) return ''
  const date = shortDay(x.next.day, lang)
  return html`<p class="feast"><span class="n">${x.days}</span> ${t('w_days', { n: x.days }).replace(/^\d+\s*/, '')}</p><p class="hint">${x.next.years ? t(x.next.years === 1 ? 'w_next_year1' : 'w_next_year', { count: x.next.years, date }) : t('w_next_days', { count: x.next.count, date })}</p>`
}

export function today(root, app) {
  root.innerHTML = '<section class="hero"></section><div class="deck"></div>'
  const hero = root.firstElementChild, deck = root.lastElementChild
  let was = ''
  const put = p => {
    hero.style.setProperty('--low', `${p.low}px`)
    for (const [side, spot] of [['left', p.left], ['right', p.right]]) {
      const el = $(`.drop.${side}`, hero)
      if (el) { el.style.setProperty('--r', `${p.r}px`); el.style.transform = `translate(${spot[0]}px, ${spot[1]}px) translate(-50%, -50%)`; el.style.opacity = p.shown }
    }
  }
  const show = () => {
    const h = app.home, n = daysUntil(h.meet, h.today)
    const top = String(html`<div class="pad" aria-hidden="true"></div>${drop(h.me, t('you'), app.seen[0], true)}${drop(h.partner, app.name, app.seen[1], false)}
      <div class="low"><div class="count">${count(n, h.meet)}</div><button class="main big" data-do="think">${icons.heart}<span>${t('think')}</span></button><p class="status">${status(app)}</p></div>`)
    if (top !== was) { hero.innerHTML = was = top; put(app.sky.place()) }
    deck.innerHTML = String(html`${h.letters_new ? html`<a class="card news" href="#/letters"><span class="seal">${icons.heart}</span><b>${t('letters_new', { name: app.name })}</b>${icons.next}</a>` : ''}
      <section class="card"><h2>${t('question')}</h2>${questionBlock(h.day, app.name)}</section>
      <section class="card"><h2>${t('photo')}</h2>${photoBlock(h.day, app.name)}</section>
      ${h.since ? html`<a class="card since" href="#/us">${feast(h)}</a>` : ''}`)
    showPhotos(deck); scrolled()
    if (n === 0 && danced !== h.today) { danced = h.today; setTimeout(() => app.sparks.fireworks(), 900) }
  }
  const scrolled = () => {
    if (!root.isConnected) return
    const y = Math.max(0, scrollY), k = Math.min(1, y / (innerHeight * .5))
    app.sky.set({ lift: y * .42, dim: k * .42 })
    const low = $('.low', hero)
    if (low) { low.style.opacity = 1 - k * 1.25; low.style.transform = `translateY(${-y * .3}px)` }
    hero.classList.toggle('past', k === 1)
  }
  show(); settle([...deck.children])
  if (gsap && !calm()) gsap.from($('.low', hero).children, { y: 26, opacity: 0, duration: .9, stagger: .09, ease: 'expo.out', clearProps: 'transform,opacity' })
  const leave = app.sky.follow(put)
  addEventListener('scroll', scrolled, { passive: true })

  // A finger on the sky shines at the other one too. Each has the own sky on the left, so the picture is mirrored between the phones.
  let mine = null, theirs = null, close = false, sent = 0
  const met = () => {
    const now = Boolean(mine && theirs && Math.hypot((mine.x - theirs.x) * innerWidth, (mine.y - theirs.y) * innerHeight) < 64)
    if (now && !close) { app.sparks.burst(mine.x * innerWidth, mine.y * innerHeight, { count: 34 }); navigator.vibrate?.([30, 50, 60]); toast(t('touching')) }
    close = now
  }
  const finger = e => { mine = { x: e.clientX / innerWidth, y: e.clientY / innerHeight }; app.sky.finger(0, mine); if (performance.now() - sent > 70) { sent = performance.now(); app.live?.touch(mine) } met() }
  const lift = () => { if (!mine) return; mine = null; close = false; app.sky.finger(0, null); app.live?.touch(null) }
  hero.addEventListener('pointerdown', e => { if (e.target.closest('.pad, .drop') && !e.target.closest('button')) finger(e) })
  hero.addEventListener('pointermove', e => { if (mine) finger(e) })
  for (const n of ['pointerup', 'pointercancel', 'pointerleave']) hero.addEventListener(n, lift)

  listen(root, { attempt: app.attempt, find: () => app.home.day, changed: e => { if (e.day === app.home.day.day) app.home.day = e; if (root.isConnected) show() }, news: app.tell })
  root.addEventListener('click', ev => app.attempt(async () => {
    const b = ev.target.closest('[data-do]'), what = b?.dataset.do
    if (what === 'meet' && await editMeet(app)) await app.refresh()
    if (what === 'place' && await editPlace(app)) await app.refresh()
    if (what === 'dance') app.sparks.fireworks(5)
    if (what === 'mood') {
      const v = await sheet(html`<h2>${t('mood_ask')}</h2><div class="moods">${Object.entries(MOODS).map(([k, f]) => html`<button value="${k}" aria-pressed="${app.home.me.mood === k}"><span>${f}</span>${t(`m_${k}`)}</button>`)}</div><button class="quiet" value="none">${t('mood_none')}</button>`)
      if (v) { await api.saveMe({ mood: v === 'none' ? null : v }); app.tell(); await app.refresh() }
    }
    if (what === 'think') {
      const from = b.getBoundingClientRect()
      if (!await api.nudge()) return toast(t('think_wait'))
      navigator.vibrate?.(30); app.sparks.burst(from.left + from.width / 2, from.top + 10, { count: 14, speed: 120 })
      const p = app.sky.place()
      await app.sparks.comet({ x: from.left + from.width / 2, y: from.top }, { x: p.right[0], y: p.right[1] })
      app.sky.press(1, 1); app.sparks.burst(p.right[0], p.right[1], { count: 30 }); setTimeout(() => app.sky.press(1, 0), 260)
      toast(t('think_sent', { name: app.name })); app.tell()
      await app.refresh()
    }
  }))
  return {
    update: show, there: () => { const s = $('.status', hero); if (s) { s.innerHTML = String(status(app)); was = '' } },
    touch: p => { theirs = p && { x: 1 - p.x, y: p.y }; app.sky.finger(1, theirs); met() },
    tick: () => { for (const el of root.querySelectorAll('[data-zone]')) if (el.dataset.zone) el.textContent = clock(el.dataset.zone) },
    leave: () => { leave(); lift(); app.sky.finger(1, null); removeEventListener('scroll', scrolled) },
  }
}
