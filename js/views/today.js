import { t, lang } from '../i18n.js'
import { html, $, sheet, toast, icons } from '../ui.js'
import { GROUPS, moodOf, oneFace } from '../moods.js'
import { seenLine } from './seen.js'
import { whenIn, timeText, ago, daysUntil, shortDay, longDay, closeness, together } from '../day.js'
import { questionBlock, photoBlock, showPhotos, listen } from '../entry.js'
import { settle, gsap, calm, buzz } from '../motion.js'
import { api } from '../backend.js'
import { editMeet, editPlace } from './settings.js'

let danced = ''

const time = (app, zone) => { const [a, b] = timeText(zone, app.look.clock === 'h12'); return html`${a}${b ? html`<small>${b}</small>` : ''}` }
const warm = (app, c) => app.look.temp === 'f' ? Math.round(c * 9 / 5 + 32) : c
// Keeps the words inside the drawn drops.
export function dropsIn(hero, p) {
  hero.style.setProperty('--low', `${p.low}px`)
  for (const [side, spot] of [['left', p.left], ['right', p.right]]) {
    const el = $(`.drop.${side}`, hero)
    if (el) { el.style.setProperty('--r', `${p.r}px`); el.style.transform = `translate(${spot[0]}px, ${spot[1]}px) translate(-50%, -50%)`; el.style.opacity = p.shown }
  }
}
// still: only to look at, on the page "App gestalten".
export const drop = (app, p, name, w, mine, still) => html`<div class="drop ${mine ? 'left' : 'right'}">
  <p class="who">${name}</p>
  <p class="time" data-zone="${p?.zone ?? ''}">${p?.zone ? time(app, p.zone) : '–:–'}</p>
  ${p?.place ? html`<p class="where"><span>${p.place}</span>${w ? html`<b>${warm(app, w.temp)}°</b>` : ''}</p>` : mine && !still ? html`<button class="where link" data-do="place">${t('add_place')}</button>` : html`<p class="where">${t('no_place')}</p>`}
  ${still ? (moodOf(p, lang) ? html`<p class="mood">${moodOf(p, lang).face}</p>` : '') : mine ? html`<button class="mood" data-do="mood" aria-label="${moodOf(p, lang) ? `${t('mood_ask')} ${moodOf(p, lang).text}` : t('mood_ask')}">${moodOf(p, lang)?.face ?? '+'}</button>`
    : moodOf(p, lang) ? html`<button class="mood" data-do="theirs" aria-label="${name}: ${moodOf(p, lang).text}, ${ago(p.mood_at, lang)}">${moodOf(p, lang).face}${p.mood_note && p.mood !== 'own' ? html`<i></i>` : ''}</button>` : ''}
</div>`

const until = (n, meet, how, date) => {
  const w = Math.floor(n / 7), rest = n % 7
  return how === 'sleeps' ? [n, t('c_sleeps', { date })] : how === 'weeks' && w ? [w, `${t('c_weeks', { n: w })}${rest ? ` ${t('c_and', { n: rest })}` : ''} ${t('c_to', { date })}`] : [n, t('until', { n, date })]
}
const count = (n, meet, how) => n === null || n < 0 ? html`<h1 class="ask-day">${t('meet_over')}</h1><button class="soft" data-do="meet">${t('meet_set')}</button>`
  : n === 0 ? html`<h1 class="ask-day"><button data-do="dance">${t('meet_today')}</button></h1>`
  : how === 'off' ? html`<h1 class="ask-day"><button data-do="meet">${t('c_on', { date: shortDay(meet, lang) })}</button></h1>`
  : html`<h1><span class="n" style="--w:${Math.round(180 + closeness(n) * 620)}">${until(n, meet, how)[0]}</span><button class="link" data-do="meet" aria-label="${until(n, meet, how)[0]} ${until(n, meet, how, longDay(meet, lang))[1]}">${until(n, meet, how, shortDay(meet, lang))[1]}</button></h1>`
// Who is there, otherwise the latest sign of the other one: a thought or a new mood.
function status({ home: h, name, peer }) {
  if (peer) return html`<b>${t('here', { name })}</b>`
  const m = moodOf(h.partner, lang), got = h.thoughts.got_at, fresh = m && h.partner.mood_at && Date.now() - new Date(h.partner.mood_at) < 864e5
  if (fresh && !(got && new Date(got) > new Date(h.partner.mood_at))) return html`${m.face} ${name}: ${m.note ?? m.text}`
  return got ? html`${t('thought', { name, ago: ago(got, lang) })}` : ''
}
async function chooseMood(app) {
  const me = app.home.me, own = me.mood === 'own'
  let now = me.mood
  const v = await sheet(html`<h2 tabindex="-1" autofocus>${t('mood_ask')}</h2>${Object.entries(GROUPS).map(([k, g]) => html`<fieldset><legend>${g[lang]}</legend><div class="moods">${Object.entries(g.moods).map(([key, x]) => html`<button type="button" data-mood="${key}" aria-pressed="${now === key}" style="--light:${x.light}"><span>${x.face}</span>${x[lang]}</button>`)}${k === 'two' ? html`<button type="button" class="wide" data-mood="own" aria-pressed="${own}"><span>${own ? me.mood_face : '✨'}</span>${t('mood_own')}</button>` : ''}</div></fieldset>`)}
    <div class="say"><div class="pair-in"><label class="face" ${own ? '' : 'hidden'}>${t('mood_face')}<input name="face" value="${own ? me.mood_face : '✨'}" autocomplete="off"></label><label><span class="ask-note">${t(own ? 'mood_word' : 'mood_note')}</span><input name="note" maxlength="60" value="${me.mood_note ?? ''}" autocomplete="off" enterkeyhint="done"></label></div>
      <div class="row">${now ? html`<button class="quiet" value="none">${t('mood_none')}</button>` : html`<button class="quiet" value="">${t('cancel')}</button>`}<button class="main" value="save" ${now ? '' : 'disabled'}>${t('mood_save')}</button></div></div>`, d => {
    d.classList.add('mood-sheet')
    const f = $('form', d), save = $('[value=save]', d)
    d.addEventListener('click', e => {
      const b = e.target.closest('[data-mood]')
      if (!b) return
      if ((now === 'own') !== (b.dataset.mood === 'own')) f.note.value = '' // a word for an own mood is no note for another one
      now = b.dataset.mood; save.disabled = false
      for (const x of d.querySelectorAll('[data-mood]')) x.setAttribute('aria-pressed', x === b)
      $('.face', d).hidden = now !== 'own'; $('.ask-note', d).textContent = t(now === 'own' ? 'mood_word' : 'mood_note')
      if (now === 'own') f.note.focus()
    })
    f.face.addEventListener('change', () => { f.face.value = oneFace(f.face.value) || '✨' })
    f.addEventListener('submit', e => { if (e.submitter?.value === 'save') { if (now === 'own' && !f.note.value.trim()) { e.preventDefault(); return f.note.focus() } picked = { mood: now, note: f.note.value.trim() || null, face: now === 'own' ? oneFace(f.face.value) || '✨' : null } } })
  })
  if (v !== 'none' && v !== 'save') return false
  await api.saveMe(v === 'none' ? { mood: null } : picked)
  return true
}
let picked = null
export function feast(home) {
  const x = together(home.since, home.today)
  if (!x) return ''
  const date = shortDay(x.next.day, lang)
  return html`<p class="feast"><span class="n">${x.days}</span> ${t('w_days', { n: x.days }).replace(/^\d+\s*/, '')}</p><p class="hint">${x.next.years ? t(x.next.years === 1 ? 'w_next_year1' : 'w_next_year', { count: x.next.years, date }) : t('w_next_days', { count: x.next.count, date })}</p>`
}

export function today(root, app) {
  root.innerHTML = '<section class="hero"></section><div class="deck"></div>'
  const hero = root.firstElementChild, deck = root.lastElementChild
  let was = '', plan = null
  const put = p => dropsIn(hero, p)
  const cards = {
    question: h => html`<section class="card"><h2>${t('question')}</h2>${questionBlock(h.day, app.name)}</section>`,
    photo: h => html`<section class="card"><h2>${t('photo')}</h2>${photoBlock(h.day, app.name)}</section>`,
    since: h => h.since ? html`<a class="card since" href="#/us">${feast(h)}</a>` : '',
    plan: () => plan ? html`<a class="card news plan" href="#/us"><span><small>${t('p_title')}</small><b>${plan.text}</b></span>${icons.next}</a>` : '',
  }
  const plans = async () => { if (!app.look.cards.includes('plan')) return; const was = plan?.text; plan = (await api.plans()).find(p => !p.done_at) ?? null; if (plan?.text !== was && root.isConnected && !app.typing()) show() }
  const show = () => {
    const h = app.home, n = daysUntil(h.meet, h.today)
    const top = String(html`<div class="pad" aria-hidden="true"></div>${drop(app, h.me, t('you'), app.seen[0], true)}${drop(app, h.partner, app.name, app.seen[1], false)}
      <div class="low"><div class="count">${count(n, h.meet, app.look.count)}</div><button class="main big" data-do="think">${icons.heart}<span>${app.look.think || t('think')}</span></button><p class="status">${status(app)}</p><p class="seen-at">${seenLine(app)}</p></div>`)
    if (top !== was) { hero.innerHTML = was = top; put(app.sky.place()) }
    deck.innerHTML = String(html`${h.letters_new ? html`<a class="card news" href="#/letters"><span class="seal">${icons.heart}</span><b>${t('letters_new', { name: app.name })}</b>${icons.next}</a>` : ''}
      ${h.date ? html`<a class="card news plan" href="#/dates"><span><small>${t('d_card', { name: app.name })}</small><b>${whenIn(h.date.at, null, lang, app.look.clock === 'h12')}</b>${h.date.text ? html`<small>${h.date.text}</small>` : ''}</span>${icons.next}</a>` : ''}
      ${app.look.cards.map(c => cards[c](h))}`)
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
  plans().catch(() => {})
  const leave = app.sky.follow(put)
  addEventListener('scroll', scrolled, { passive: true })

  // A finger on the sky shines at the other one too. Each has the own sky on the left, so the picture is mirrored between the phones.
  let mine = null, theirs = null, close = false, sent = 0
  const met = () => {
    const now = Boolean(mine && theirs && Math.hypot((mine.x - theirs.x) * innerWidth, (mine.y - theirs.y) * innerHeight) < 64)
    if (now && !close) { app.sparks.burst(mine.x * innerWidth, mine.y * innerHeight, { count: 34 }); buzz([30, 50, 60]); toast(t('touching')) }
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
    if (what === 'mood' && await chooseMood(app)) { app.tell(); await app.refresh() }
    if (what === 'theirs') {
      const m = moodOf(app.home.partner, lang)
      await sheet(html`<div class="their-mood"><span>${m.face}</span><h2>${app.name}: ${m.text}</h2>${m.note ? html`<p class="hand">${m.note}</p>` : ''}<p class="hint">${ago(app.home.partner.mood_at, lang)}</p></div><div class="row"><button class="main" value="">${t('close')}</button></div>`)
    }
    if (what === 'think') {
      const from = b.getBoundingClientRect()
      if (!await api.nudge()) return toast(t('think_wait'))
      buzz(30); app.sparks.burst(from.left + from.width / 2, from.top + 10, { count: 14, speed: 120 })
      const p = app.sky.place()
      await app.sparks.comet({ x: from.left + from.width / 2, y: from.top }, { x: p.right[0], y: p.right[1] })
      app.sky.press(1, 1); app.sparks.burst(p.right[0], p.right[1], { count: 30 }); setTimeout(() => app.sky.press(1, 0), 260)
      toast(t('think_sent', { name: app.name })); app.tell()
      await app.refresh()
    }
  }))
  return {
    update: () => { show(); plans().catch(() => {}) }, there: () => { const s = $('.status', hero); $('.seen-at', hero)?.replaceChildren(); const w = $('.seen-at', hero); if (w) w.innerHTML = String(html`${seenLine(app)}`); if (s) { s.innerHTML = String(html`${status(app)}`); was = '' } },
    touch: p => { theirs = p && { x: 1 - p.x, y: p.y }; app.sky.finger(1, theirs); met() },
    tick: () => { for (const el of root.querySelectorAll('[data-zone]')) if (el.dataset.zone) el.innerHTML = String(html`${time(app, el.dataset.zone)}`) },
    leave: () => { leave(); lift(); app.sky.finger(1, null); removeEventListener('scroll', scrolled) },
  }
}
