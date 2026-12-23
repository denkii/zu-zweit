import { t, lang } from '../i18n.js'
import { html, $, sheet, toast } from '../ui.js'
import { longDay } from '../day.js'
import { search } from '../weather.js'
import { api } from '../backend.js'
import { pushState, turnOn, turnOff } from '../push.js'

export async function editMeet(app) {
  let day = app.home.meet ?? ''
  const v = await sheet(html`<h2>${t('s_meet')}</h2><label>${t('meet_set')}<input type="date" name="day" value="${day}" min="${app.home.today}"></label>
    <div class="row">${day ? html`<button class="quiet" value="clear" formnovalidate>${t('s_meet_clear')}</button>` : html`<button class="quiet" value="" formnovalidate>${t('cancel')}</button>`}<button class="main" value="save">${t('save')}</button></div>`, d => {
    $('[name=day]', d).addEventListener('input', e => { day = e.target.value })
  })
  if (v === 'clear') await api.meet(null)
  else if (v === 'save' && day) await api.meet(day)
  else return false
  return true
}
export async function editPlace(app) {
  let found = []
  const v = await sheet(html`<h2>${t('s_place')}</h2><label>${t('s_search')}<input name="q" type="search" autocomplete="off" enterkeyhint="search"></label><div class="found" aria-live="polite"></div><p class="hint">${t('s_place_note')}</p><button class="quiet" value="">${t('cancel')}</button>`, d => {
    let timer, turn = 0
    const run = async () => {
      const q = $('[name=q]', d).value.trim(), mine = ++turn
      if (q.length < 2) return
      let out
      try { found = await search(q); out = found.length ? html`${found.map((f, i) => html`<button value="${i}">${f.place}<small>${f.more}</small></button>`)}` : html`<p>${t('s_none')}</p>` } catch { out = html`<p>${t('offline')}</p>` }
      if (mine === turn) $('.found', d).innerHTML = String(out)
    }
    $('[name=q]', d).addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 350) })
    $('[name=q]', d).addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(timer); run() } })
  })
  const f = v === '' ? null : found[Number(v)]
  if (!f) return false
  const { more, ...p } = f
  await api.saveMe(p)
  return true
}

export function settings(root, app) {
  let push = null, key = null
  const show = () => {
    const { me, meet } = app.home
    root.innerHTML = String(html`<header class="head"><h1>${t('us')}</h1></header>
      <section class="set"><h2>${t('s_meet')}</h2><p>${meet ? longDay(meet, lang) : t('meet_over')}</p><button class="soft" data-do="meet">${t('meet_set')}</button></section>
      <section class="set"><h2>${t('s_you')}</h2>
        <form data-form="name"><label>${t('s_name')}<input name="name" maxlength="40" value="${me.name}" autocomplete="given-name"></label><button class="soft">${t('save')}</button></form>
        <p>${t('s_place')}: <b>${me.place ?? t('no_place')}</b></p><button class="soft" data-do="place">${t('add_place')}</button>
        <fieldset><legend>${t('s_lang')}</legend>${[['de', 'Deutsch'], ['en', 'English']].map(([k, n]) => html`<label class="choice"><input type="radio" name="lang" value="${k}" ${lang === k ? 'checked' : ''}>${n}</label>`)}</fieldset></section>
      <section class="set"><h2>${t('s_push')}</h2>
        <p>${push === 'on' ? t('s_push_is') : push === 'home' ? t('s_push_home') : push === 'no' ? t('s_push_no') : push === 'denied' ? t('s_push_denied') : ''}</p>
        ${push === 'off' ? html`<button class="main" data-do="push">${t('s_push_on')}</button>` : push === 'on' ? html`<button class="soft" data-do="nopush">${t('s_push_off')}</button>` : ''}</section>
      <section class="set"><button class="quiet" data-do="out">${t('s_out')}</button></section>`)
  }
  root.addEventListener('submit', ev => { ev.preventDefault(); app.attempt(async () => { await api.saveMe({ name: ev.target.name.value }); toast(t('s_saved')); await app.refresh() }) })
  root.addEventListener('change', ev => { if (ev.target.name === 'lang') app.attempt(async () => { await api.saveMe({ lang: ev.target.value }); await app.refresh() }) })
  root.addEventListener('click', ev => app.attempt(async () => {
    const what = ev.target.closest('[data-do]')?.dataset.do
    if (what === 'meet' && await editMeet(app)) await app.refresh()
    if (what === 'place' && await editPlace(app)) await app.refresh()
    if (what === 'push') { push = await turnOn(key); show() }
    if (what === 'nopush') { await turnOff(); push = 'off'; show() }
    if (what === 'out') { await turnOff().catch(() => {}); await api.signOut() }
  }))
  show()
  Promise.all([pushState(), api.pushKey()]).then(([p, k]) => { push = p === 'off' && !k ? 'no' : p; key = k; if (root.isConnected && !app.typing()) show() }, () => {})
  return { update: show }
}
