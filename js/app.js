import { api, isDemo } from './backend.js'
import { t, lang, setLang } from './i18n.js'
import { html, $, icons, toast } from './ui.js'
import { today } from './views/today.js'
import { letters } from './views/letters.js'
import { diary } from './views/diary.js'
import { settings } from './views/settings.js'
import { login } from './views/login.js'

const pages = { '': ['today', today], letters: ['letters', letters], diary: ['diary', diary], us: ['us', settings] }
const main = $('#main'), nav = $('#nav')
let view = null, signedIn = false, inside = false, last = ''

const app = {
  home: null,
  get name() { return app.home?.partner?.name || t('partner') },
  typing: () => Boolean(document.activeElement?.closest('#main input, #main textarea, dialog')) || Boolean($('dialog[open]')),
  async refresh() {
    app.home = await api.home()
    const now = JSON.stringify(app.home), changedLang = app.home.me.lang !== lang
    setLang(app.home.me.lang)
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
const page = () => location.hash.replace(/^#\/?/, '')
function menu() {
  $('#demo').textContent = t('demo')
  const here = pages[page()] ? page() : ''
  nav.innerHTML = String(html`${Object.entries(pages).map(([path, [key]]) => html`<a href="#/${path}" ${here === path ? html`aria-current="page"` : ''}>${icons[key]}<span>${t(key)}</span>${key === 'letters' && app.home.letters_new ? html`<i>${app.home.letters_new}</i>` : ''}</a>`)}`)
}
function route() {
  if (!inside) return
  const [key, make] = pages[page()] ?? pages['']
  const root = document.createElement('div')
  root.className = `page ${key}`
  main.replaceChildren(root)
  document.title = `${t(key)} | Zu zweit`
  menu(); view = make(root, app); scrollTo(0, 0)
  if (last) app.refresh().catch(() => {})
}
function out(message) {
  signedIn = waiting = inside = false; view = null; app.home = null; last = ''
  nav.hidden = true
  login(main, () => { signedIn = true; enter() }, message)
}
const soon = ms => new Promise((_, no) => setTimeout(() => no(Object.assign(new Error('slow'), { code: 'offline' })), ms))
let trying = false, waiting = false
function hold(text, button) {
  main.innerHTML = String(html`<div class="page wait"><p>${text}</p>${button ? html`<button class="main">${t('retry')}</button>` : ''}</div>`)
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
  route()
}
addEventListener('hashchange', () => { route(); main.focus({ preventScroll: true }) })
const again = () => { if (waiting && !document.hidden) enter(); if (inside && !document.hidden && !app.typing()) { app.refresh().catch(() => {}); view?.look?.() } }
document.addEventListener('visibilitychange', again); addEventListener('online', again)
setInterval(again, 30000); setInterval(() => { if (waiting) again() }, 5000)
setInterval(() => view?.tick?.(), 5000)

setLang(lang)
$('#demo').hidden = !isDemo
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {})
signedIn = await api.start(() => { if (signedIn) out() })
if (signedIn) enter(); else out()
