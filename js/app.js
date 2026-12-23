import { api, isDemo } from './backend.js'
import { t, lang, setLang } from './i18n.js'
import { html, $, icons, toast } from './ui.js'
import { hourIn, sky as look, sunAt, daysUntil, closeness } from './day.js'
import { heaven, picture, LOOKS } from './heaven.js'
import { sparks } from './sparks.js'
import { weather } from './weather.js'
import { glide, toTop, calm, gsap, moves } from './motion.js'
import { PLAIN, OPTIONS, clean, slim, dress, rgb } from './looks.js'
import { moodOf } from './moods.js'
import { style } from './views/style.js'
import { today } from './views/today.js'
import { letters } from './views/letters.js'
import { diary } from './views/diary.js'
import { settings } from './views/settings.js'
import { dates } from './views/dates.js'
import { GAMES } from './dates.js'
import { admin } from './views/admin.js'
import { login } from './views/login.js'

const pages = { '': ['today', today], dates: ['dates', dates], letters: ['letters', letters], diary: ['diary', diary], us: ['us', settings], admin: ['a_title', admin, 'us'], style: ['y_title', style, 'us'] }
const main = $('#main'), nav = $('#nav')
let view = null, signedIn = false, inside = false, last = '', turn = 0, saving = 0
// The look is also kept on the device, so the app opens in it before the server has answered.
const kept = { get() { try { return JSON.parse(localStorage.getItem('zz-look')) } catch { return null } }, set(v) { if (!isDemo) try { localStorage.setItem('zz-look', JSON.stringify(v)) } catch { /* then it comes with the next answer */ } } }

const app = {
  home: null, seen: [null, null], live: null, peer: false, where: '', last: null, left: 0, showSeen: null,
  look: clean(PLAIN), sky: heaven($('#sky'), calm), sparkCanvas: $('#sparks'), sparks: sparks($('#sparks')),
  get name() { return app.look.call || app.home?.partner?.name || t('partner') },
  days: () => daysUntil(app.home.meet, app.home.today),
  tell: () => app.live?.news(), // the other phone looks at once instead of in half a minute
  typing: () => Boolean(document.activeElement?.closest('#main input:not([type=radio]), #main textarea, dialog')) || Boolean($('dialog[open]')),
  // Puts a look on. save: somebody just chose it, so send it to the server a moment later.
  wear(look, save) {
    app.look = clean(look); dress(app.look); moves(app.look); app.sparks.shape = app.look.spark; paint()
    if (!save) return
    turn++; kept.set(slim(app.look)); clearTimeout(saving); saving = setTimeout(app.keep, 700)
  },
  async keep() {
    if (!saving) return
    clearTimeout(saving)
    const mine = turn
    try { await api.saveMe({ style: slim(app.look) }); if (mine === turn) { saving = 0; app.tell() } } catch (e) { console.warn(e); if (app.home) saving = setTimeout(app.keep, 8000); else saving = 0 }
  },
  async refresh() {
    const mine = turn
    app.home = await api.home()
    if (!saving && mine === turn && JSON.stringify(slim(app.home.me.style)) !== JSON.stringify(slim(app.look))) { kept.set(slim(app.home.me.style)); app.wear(app.home.me.style) }
    const now = JSON.stringify(app.home), changedLang = app.home.me.lang !== lang
    setLang(app.home.me.lang)
    if (now !== last) paint()
    if (changedLang) route()
    else if (now !== last) { view?.update?.(); menu() }
    last = now
  },
  // Runs what a tap started; says in plain words when it did not work.
  async attempt(work) {
    try { await work() } catch (e) {
      if (e.code === '42501') return out(t('in_not'))
      if (e.code === 'ZZ001') { await app.refresh().catch(() => {}); return }
      console.warn(e)
      toast(t('offline'))
    }
  },
}
// The sky of a person: the real hour and the real weather of their place.
function skyOf(p, seen) {
  const { sky, weather: shown } = app.look, side = p === app.home?.partner ? 1 : 0
  if (sky !== 'real') return picture({ look: sky, x: side ? 80 : 24, y: side ? 16 : 12, moon: LOOKS[sky].night > .6, kind: LOOKS[sky].kind ?? 'clear' })
  const hour = hourIn(p?.zone ?? undefined), s = sunAt(hour, seen)
  return picture({ look: look(hour, seen), x: s.x, y: s.y * .84, moon: s.moon, kind: shown ? seen?.kind ?? 'clear' : 'clear' })
}
const tint = p => { const m = app.look.glow ? moodOf(p, lang) : null; return m ? [...rgb(m.light), 1] : [1, 1, 1, 0] }
// The stars of today: every "thinking of you" hangs in the sky of the one who got it. They keep clear of the drops.
const star = (side, i) => ({ id: `${side}${i}`, x: (side ? .54 : .04) + ((i * 29 + 11) % 43) / 100, y: i % 2 ? .77 + ((i * 7) % 11) / 100 : .06 + ((i * 5) % 12) / 100 })
function paint() {
  const h = app.home, light = rgb(OPTIONS.lamp[app.look.lamp].hex)
  if (!h) { app.sky.skies(skyOf({ zone: 'Europe/Zurich' }), skyOf({ zone: 'Asia/Tokyo' })); app.sky.gifts([]); app.sky.set({ light, tintA: [1, 1, 1, 0], tintB: [1, 1, 1, 0], join: .42, show: 1, low: .5, lampA: .8, lampB: .8, dim: 0, lift: 0 }); return }
  app.sky.skies(skyOf(h.me, app.seen[0]), skyOf(h.partner, app.seen[1]))
  const own = inside && ['', 'style'].includes(page())
  app.sky.set({ light, tintA: tint(h.me), tintB: tint(h.partner), join: closeness(app.days()), show: own ? 1 : 0, low: own ? .5 : .8, lampA: 1, lampB: app.peer ? 1 : .06, ...own ? {} : { dim: .34, lift: 0 } })
  app.sky.gifts([...Array.from({ length: Math.min(12, h.thoughts.got) }, (_, i) => star(0, i)), ...Array.from({ length: Math.min(12, h.thoughts.sent) }, (_, i) => star(1, i))])
}
async function outside() {
  if (!app.home) return paint()
  const next = await Promise.all([weather(app.home.me), weather(app.home.partner)]), news = JSON.stringify(next) !== JSON.stringify(app.seen)
  app.seen = next; paint()
  if (news && ['', 'style'].includes(page()) && !app.typing()) view?.update?.()
}
const whole = () => location.hash.replace(/^#\/?/, ''), page = () => whole().split('/')[0], sub = () => whole().split('/')[1]
function menu(jump) {
  $('#demo').textContent = t('demo')
  const here = pages[page()]?.[2] ?? (pages[page()] ? page() : '')
  if (!nav.firstElementChild) nav.innerHTML = '<span class="lens"></span>'
  for (const a of nav.querySelectorAll('a')) a.remove()
  nav.insertAdjacentHTML('beforeend', String(html`${Object.entries(pages).filter(([, p]) => !p[2]).map(([path, [key]]) => html`<a href="#/${path}" ${here === path ? html`aria-current="page"` : ''}>${icons[key]}<span>${t(key)}</span>${key === 'letters' && app.home.letters_new ? html`<i>${app.home.letters_new}</i>` : ''}</a>`)}`))
  const to = $('a[aria-current]', nav), was = nav.dataset.here
  nav.dataset.here = here
  glide($('.lens', nav), to, jump || was === undefined || was === here)
}
function route() {
  if (!inside) return
  view?.leave?.(); view = null
  const [key, make] = pages[page()] ?? pages['']
  const root = document.createElement('div')
  root.className = `page ${pages[page()] ? page() || 'today' : 'today'}`
  main.replaceChildren(root)
  document.title = `${t(key)} | Zu zweit`
  toTop(); menu(); paint(); view = make(root, app, sub()); tellWhere()
  if (last) app.refresh().catch(() => {})
}
function out(message) {
  signedIn = waiting = inside = false; view?.leave?.(); view = null; app.home = null; last = ''; app.seen = [null, null]; clearTimeout(saving); saving = 0; turn++; app.wear(PLAIN)
  app.live?.stop(); app.live = null; app.peer = false; app.where = ''; app.last = null; app.showSeen = null; near = false
  nav.hidden = true; paint()
  login(main, () => { signedIn = true; enter() }, message)
}
// "I am here", every half minute while the app is in front. The answer says when the other one was last here.
async function ping(show) {
  if (!inside || document.hidden && show === undefined) return
  const r = await api.here(show); if (!inside) return
  app.last = r.seen; app.showSeen = r.show; tellWhere(); view?.there?.()
}
app.setSeen = async show => { await ping(show); app.tell() }
// Whoever hides it is only seen, and only sees the other one, inside a game. Until the server has answered nothing is shown.
let near = false
const inGame = () => page() === 'dates' && Object.hasOwn(GAMES, sub() ?? '')
const tellWhere = () => { app.live?.at(inGame() ? whole() : '', app.showSeen === true); meet() }
function meet() {
  const on = near && (app.showSeen === true || inGame())
  if (on === app.peer) return
  app.peer = on; paint(); view?.there?.()
  if (on && page() === '' && scrollY < 80 && !calm()) { const p = app.sky.place(); app.sparks.burst(innerWidth / 2 + p.house, p.low - 24, { count: 12, speed: 70, colors: ['#ffd08a', '#fff3d6'] }) }
}
const invite = k => toast(t('g_invite', { name: app.name, game: GAMES[k].name[lang] }), { text: t('g_join'), run: () => { location.hash = `#/dates/${k}` } })
function meetLive() {
  app.live?.stop()
  app.live = api.live({
    here(on, where = '') {
      const moved = where !== app.where, k = where.split('/')[1], gone = near && !on; app.where = where; near = on
      if (moved && Object.hasOwn(GAMES, k ?? '') && whole() !== where && !app.typing()) invite(k)
      if (gone) { app.left = Date.now(); if (inside) ping().catch(() => {}) }
      const was = app.peer; meet(); if (moved && was === app.peer) view?.there?.()
    },
    touch(p) { if (app.peer) view?.touch?.(p) },
    game(p) { if (p.k === 'call' && Object.hasOwn(GAMES, p.g ?? '') && whole() !== `dates/${p.g}`) invite(p.g); view?.hear?.(p) },
    news() { view?.news?.(); if (!app.typing()) app.refresh().then(() => { if (page() === 'us') view?.update?.() }).catch(() => {}) },
  })
}
const soon = ms => new Promise((_, no) => setTimeout(() => no(Object.assign(new Error('slow'), { code: 'offline' })), ms))
let trying = false, waiting = false
function hold(text, button) {
  main.innerHTML = String(html`<div class="page wait"><p class="card">${text}</p>${button ? html`<button class="main">${t('retry')}</button>` : ''}</div>`)
  if (button) $('button', main).onclick = () => { hold(t('loading')); enter() }
}
async function enter() {
  if (trying) return
  trying = true
  if (!waiting) hold(t('loading'))
  try { app.home = await Promise.race([api.home(), soon(6000)]) } catch (e) {
    trying = false
    if (e.code === '42501') { waiting = false; await api.signOut().catch(() => {}); return out(t('in_not')) }
    if (!signedIn) return
    waiting = true; hold(t('waiting'), true)
    return
  }
  trying = waiting = false
  setLang(app.home.me.lang); last = JSON.stringify(app.home)
  inside = true; nav.hidden = false
  navigator.storage?.persist?.().catch(() => {}) // asks the browser not to clear the saved sign-in
  route(); meetLive(); tellWhere(); ping().catch(() => {}); outside().catch(() => {})
  if (gsap && !calm()) gsap.from(nav, { y: 90, duration: .9, ease: 'back.out(1.3)', clearProps: 'transform' })
}
addEventListener('pagehide', () => app.keep())
addEventListener('hashchange', () => { route(); if (inside) main.focus({ preventScroll: true }) })
const again = () => { if (waiting && !document.hidden) enter(); if (inside && !document.hidden) { view?.news?.(); ping().catch(() => {}) } if (inside && !document.hidden && !app.typing()) { app.refresh().catch(() => {}); outside().catch(() => {}) } }
document.addEventListener('visibilitychange', again); addEventListener('online', again)
setInterval(again, 30000); setInterval(() => { if (waiting) again() }, 5000)
setInterval(() => view?.tick?.(), 5000); setInterval(() => { if (!document.hidden) paint() }, 60000)
addEventListener('resize', () => { if (inside) menu(true) })
document.addEventListener('gesturestart', e => e.preventDefault())

setLang(lang); app.wear(kept.get())
$('#demo').hidden = !isDemo
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {})
signedIn = await api.start(() => { if (signedIn) out() })
if (signedIn) enter(); else out()
