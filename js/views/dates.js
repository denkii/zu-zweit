// "Dates": the date of the week as an invitation, thirteen small games, own cards, and a time for the two.
import { t, lang } from '../i18n.js'
import { html, $, sheet, ask, toast, icons } from '../ui.js'
import { api } from '../backend.js'
import { GAMES, OWN, themeOf } from '../dates.js'
import { status, sides } from '../games.js'
import { whenIn, plus } from '../day.js'
import { settle } from '../motion.js'
import { LOOKS } from '../heaven.js'
import { game } from './game.js'
import { seenLine } from './seen.js'

const local = d => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16)
export async function editDate(app, theme) {
  const now = app.home.date, soon = new Date(Date.now() + 36e5); soon.setMinutes(0, 0, 0); if (soon < Date.now() + 3e5) soon.setHours(soon.getHours() + 1)
  const both = v => { const d = new Date(v); return v && !Number.isNaN(+d) && app.home.partner?.zone ? t('d_theirs', { name: app.name, when: whenIn(d.toISOString(), app.home.partner.zone, lang, app.look.clock === 'h12') }) : '' }
  let at = '', text = ''
  const v = await sheet(html`<h2>${t('d_when')}</h2><label>${t('d_your_time')}<input type="datetime-local" name="at" value="${local(now ? new Date(now.at) : soon)}"></label><p class="hint both"></p>
    <label>${t('d_what')}<input name="text" maxlength="80" value="${now?.text ?? theme?.[lang].name ?? ''}" autocomplete="off"></label><div class="row">${now ? html`<button class="quiet" value="none">${t('d_remove')}</button>` : html`<button class="quiet" value="">${t('cancel')}</button>`}<button class="main" value="save">${t('d_save')}</button></div>`, d => {
    const f = $('form', d), show = () => { $('.both', d).textContent = both(f.at.value) }
    f.at.addEventListener('input', show); show()
    f.addEventListener('submit', e => { if (e.submitter?.value !== 'save') return; const w = new Date(f.at.value); if (!f.at.value || Number.isNaN(+w) || w < Date.now() - 6e5) { e.preventDefault(); toast(t('d_future')); return f.at.focus() } at = w.toISOString(); text = f.text.value.trim() })
  })
  if (v === 'none') { await api.setDate(null, null); return true }
  if (v !== 'save') return false
  await api.setDate(at, text || null); toast(t('d_told', { name: app.name })); return true
}
export function dates(root, app, sub) {
  if (Object.hasOwn(GAMES, sub ?? '')) { root.classList.add('one-game'); return game(root, app, sub) }
  let data = null, open = '', drafts = { who: '', know: '', twin: '', story: '' }, kind = 'who'
  const h12 = () => app.look.clock === 'h12'
  const tile = k => { const G = GAMES[k], s = data ? status(k, data.games[k]) : 'new', there = app.peer && app.where === `dates/${k}`; return html`<li><a class="game s-${s}" href="#/dates/${k}"><span aria-hidden="true">${G.face}</span><b>${G.name[lang]}</b><small class="${there || s === 'turn' ? 'turn' : ''}">${there ? t('d_inside', { name: app.name }) : t(`d_${s}`, { name: app.name })}</small></a></li>` }
  const appointment = () => { const d = app.home.date; return d ? html`<div class="meet-at"><b>${whenIn(d.at, null, lang, h12())}</b>${app.home.partner?.zone ? html`<small>${t('d_theirs', { name: app.name, when: whenIn(d.at, app.home.partner.zone, lang, h12()) })}</small>` : ''}${d.text ? html`<span>${d.text}</span>` : ''}</div>` : '' }
  const show = () => {
    const week = data?.week ?? monday(app.home.today), T = themeOf(week), W = T[lang], waiting = data?.cards ?? []
    root.innerHTML = String(html`<header class="head"><h1>${t('dates')}</h1>${seenLine(app)}</header>
      <section class="ticket"><div class="view" style="background:linear-gradient(${LOOKS[T.sky].sky.join()})" aria-hidden="true"><span>${T.face}</span></div><div class="stub">
        <small>${t('d_week')}</small><h2 class="hand">${W.name}</h2><p>${W.ready}</p><ol class="steps">${T.games.map(k => html`<li><a href="#/dates/${k}">${GAMES[k].face} ${GAMES[k].name[lang]}</a></li>`)}</ol><p class="talk"><small>${t('d_talk')}</small>${W.talk}</p>${appointment()}
        <button class="main" data-do="date">${t(app.home.date ? 'd_change' : 'd_make')}</button></div></section>
      <section class="games"><h2>${t('d_games')}</h2><p class="hint">${t('d_monday')}</p><ul>${Object.keys(GAMES).map(tile)}</ul></section>
      <section class="card own"><h2>${t('d_own')}</h2><p class="hint">${t('d_own_note', { name: app.name })}</p><form novalidate><fieldset><legend>${t('d_for')}</legend>${Object.keys(OWN).map(k => html`<label class="choice"><input type="radio" name="kind" value="${k}" ${k === kind ? 'checked' : ''}><span>${GAMES[k].name[lang]}</span></label>`)}</fieldset>
        <label><span class="what">${t(`d_own_${kind}`)}</span><input name="text" maxlength="140" value="${drafts[kind]}" placeholder="${t(`d_ex_${kind}`)}" autocomplete="off" enterkeyhint="done"></label><button class="main">${t('d_add')}</button></form>
        ${waiting.length ? html`<h3>${t('d_waiting')}</h3><ul class="rows">${waiting.map(c => html`<li><div><b>${c.text}</b><small>${GAMES[c.game].name[lang]}</small></div><button class="round small" data-card="${c.id}" aria-label="${t('p_delete', { text: c.text })}">${icons.close}</button></li>`)}</ul>` : ''}</section>`)
  }
  const load = async () => { const before = JSON.stringify(data); data = await api.games(); if (root.isConnected && before !== JSON.stringify(data) && !app.typing()) show() }
  show(); settle([...root.querySelectorAll('.ticket, .games')])
  load().catch(e => app.attempt(async () => { throw e }))
  root.addEventListener('input', e => { if (e.target.name === 'text') drafts[kind] = e.target.value })
  root.addEventListener('change', e => { if (e.target.name === 'kind') { kind = e.target.value; const f = $('.own form', root); $('.what', f).textContent = t(`d_own_${kind}`); f.text.value = drafts[kind]; f.text.placeholder = t(`d_ex_${kind}`) } })
  root.addEventListener('submit', e => { e.preventDefault(); const f = e.target, text = f.text.value.trim(); if (!text) return f.text.focus()
    if (kind === 'know' && (sides(text).length !== 2 || !sides(text).every(Boolean))) { toast(t('d_slash')); return f.text.focus() }
    app.attempt(async () => { try { const now = await api.cardAdd(kind, text); drafts[kind] = ''; f.text.value = ''; f.text.blur(); toast(t(now ? 'd_added_now' : 'd_added')); app.tell(); await load() } catch (x) { if (x.code !== 'ZZ003') throw x; toast(t('d_enough')) } }) })
  root.addEventListener('click', e => app.attempt(async () => {
    const b = e.target.closest('button'); if (!b) return
    if (b.dataset.do === 'date' && await editDate(app, themeOf(data?.week ?? monday(app.home.today)))) { app.tell(); await app.refresh(); show() }
    if (b.dataset.card) { await api.cardDelete(b.dataset.card); await load() }
  }))
  const quietly = () => { if (!app.typing()) show() }
  return { news: () => load().catch(() => {}), there: quietly, update: quietly }
}
export const monday = day => plus(day, -((new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7))
