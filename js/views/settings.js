import { t, lang } from '../i18n.js'
import { html, $, sheet, toast, icons } from '../ui.js'
import { longDay } from '../day.js'
import { search } from '../weather.js'
import { api } from '../backend.js'
import { settle } from '../motion.js'
import { seenAlways } from './seen.js'
import { feast } from './today.js'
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

async function editSince(app) {
  let day = app.home.since ?? ''
  const v = await sheet(html`<h2>${t('w_since')}</h2><label>${t('w_since_set')}<input type="date" name="day" value="${day}" max="${app.home.today}"></label>
    <div class="row">${day ? html`<button class="quiet" value="clear" formnovalidate>${t('s_meet_clear')}</button>` : html`<button class="quiet" value="" formnovalidate>${t('cancel')}</button>`}<button class="main" value="save">${t('save')}</button></div>`, d => {
    $('[name=day]', d).addEventListener('input', e => { day = e.target.value })
  })
  if (v !== 'clear' && !(v === 'save' && day)) return false
  await api.since(v === 'clear' ? null : day)
  return true
}

export function settings(root, app) {
  let push = null, key = null, plans = null, text = ''
  const plan = p => html`<li class="${p.done_at ? 'done' : ''}"><button class="tick" data-do="tick" data-id="${p.id}" role="checkbox" aria-checked="${Boolean(p.done_at)}" aria-label="${p.text}">${icons.check}</button><span>${p.text}</span><button class="round small" data-do="drop" data-id="${p.id}" aria-label="${t('p_delete', { text: p.text })}">${icons.close}</button></li>`
  const show = () => {
    const { me, meet, since, partner } = app.home
    root.innerHTML = String(html`<header class="head"><h1>${t('us')}</h1></header>
      <section class="card since">${since ? feast(app.home) : html`<h2>${t('w_since_set')}</h2>`}<button class="soft" data-do="since">${since ? longDay(since, lang) : t('meet_set')}</button></section>
      <section class="card plans"><h2>${t('p_title')}</h2>
        <form data-form="plan"><label class="sr" for="plan">${t('p_hint')}</label><input id="plan" name="plan" maxlength="120" placeholder="${t('p_hint')}" autocomplete="off" value="${text}"><button class="main">${t('p_add')}</button></form>
        ${!plans ? '' : plans.length ? html`<ul>${plans.map(plan)}</ul>` : html`<p class="hint">${t('p_none')}</p>`}</section>
      <section class="card"><h2>${t('s_meet')}</h2><p>${meet ? longDay(meet, lang) : t('meet_over')}</p><button class="soft" data-do="meet">${t('meet_set')}</button></section>
      <section class="card"><h2>${t('s_you')}</h2>
        <form data-form="name"><label>${t('s_name')}<input name="name" maxlength="40" value="${me.name}" autocomplete="given-name"></label><button class="soft">${t('save')}</button></form>
        <div class="line"><p>${t('s_place')}<br><b>${me.place ?? t('no_place')}</b></p><button class="soft" data-do="place">${t('add_place')}</button></div>
        <fieldset><legend>${t('s_lang')}</legend>${[['de', 'Deutsch'], ['en', 'English']].map(([k, n]) => html`<label class="choice"><input type="radio" name="lang" value="${k}" ${lang === k ? 'checked' : ''}><span>${n}</span></label>`)}</fieldset></section>
      <section class="card"><h2>${t('o_title')}</h2><p class="both-seen">${app.home.partner ? seenAlways(app) : ''}</p><label class="switch"><span>${t('o_show')}<small>${t('o_note', { name: app.name })}</small></span><input type="checkbox" role="switch" name="seen" ${app.showSeen === false ? '' : 'checked'}><i></i></label></section>
      <a class="card news design" href="#/style"><i></i><span><b>${t('y_title')}</b><small>${t('y_open')}</small></span>${icons.next}</a>
      <section class="card"><h2>${t('s_push')}</h2>
        <p>${push === 'on' ? t('s_push_is') : push === 'home' ? t('s_push_home') : push === 'no' ? t('s_push_no') : push === 'denied' ? t('s_push_denied') : ''}</p>
        ${push === 'off' ? html`<button class="main" data-do="push">${t('s_push_on')}</button>` : push === 'on' ? html`<button class="soft" data-do="nopush">${t('s_push_off')}</button>` : ''}</section>
      ${me.admin ? html`<a class="card news" href="#/admin"><b>${t('a_open')}</b>${icons.next}</a>` : partner?.admin ? html`<p class="hint inset">${t('a_is', { name: app.name })}</p>` : ''}
      <button class="quiet" data-do="out">${t('s_out')}</button>`)
  }
  const load = async () => { plans = await api.plans(); if (root.isConnected && !app.typing()) show() }
  root.addEventListener('input', ev => { if (ev.target.name === 'plan') text = ev.target.value })
  root.addEventListener('submit', ev => {
    ev.preventDefault()
    const f = ev.target
    app.attempt(async () => {
      if (f.dataset.form === 'plan') {
        if (!f.plan.value.trim()) return f.plan.focus()
        await api.planAdd(f.plan.value); text = ''; plans = await api.plans(); show(); $('#plan', root).focus({ preventScroll: true }); return app.tell()
      }
      await api.saveMe({ name: f.name.value }); toast(t('s_saved')); app.tell(); await app.refresh()
    })
  })
  root.addEventListener('change', ev => { if (ev.target.name === 'seen') app.attempt(async () => { await app.setSeen(ev.target.checked); toast(t(ev.target.checked ? 'o_is_on' : 'o_is_off')) }); if (ev.target.name === 'lang') app.attempt(async () => { await api.saveMe({ lang: ev.target.value }); await app.refresh() }) })
  root.addEventListener('click', ev => app.attempt(async () => {
    const b = ev.target.closest('[data-do]'), what = b?.dataset.do, p = plans?.find(x => x.id === b?.dataset.id)
    if (what === 'since' && await editSince(app)) { app.tell(); await app.refresh() }
    if (what === 'meet' && await editMeet(app)) { app.tell(); await app.refresh() }
    if (what === 'place' && await editPlace(app)) { app.tell(); await app.refresh() }
    if (what === 'tick') {
      const r = b.getBoundingClientRect(), done = !p.done_at
      await api.planDone(p.id, done)
      if (done) { app.sparks.burst(r.left + r.width / 2, r.top + r.height / 2, { count: 22, speed: 150 }); toast(t('p_yes')) }
      app.tell(); await load()
    }
    if (what === 'drop') { await api.planDelete(p.id); app.tell(); await load(); toast(t('p_gone'), { text: t('p_undo'), run: () => app.attempt(async () => { await api.planAdd(p.text); if (p.done_at) { const back = (await api.plans()).find(x => x.text === p.text && !x.done_at); if (back) await api.planDone(back.id, true) } app.tell(); await load() }) }) }
    if (what === 'push') { push = await turnOn(key); show() }
    if (what === 'nopush') { await turnOff(); push = 'off'; show() }
    if (what === 'out') { await turnOff().catch(() => {}); await api.signOut() }
  }))
  show(); settle([...root.children].slice(1, 6)); app.attempt(load)
  Promise.all([pushState(), api.pushKey()]).then(([p, k]) => { push = p === 'off' && !k ? 'no' : p; key = k; if (root.isConnected && !app.typing()) show() }, () => {})
  return { update: () => { show(); load().catch(() => {}) }, there: () => { const p = $('.both-seen', root), b = $('[name=seen]', root); if (p && app.home.partner) p.innerHTML = String(seenAlways(app)); if (b) b.checked = app.showSeen !== false } }
}
