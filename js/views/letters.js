import { t, lang } from '../i18n.js'
import { html, $, ask, sheet, toast } from '../ui.js'
import { ago, daysUntil, longDay } from '../day.js'
import { api } from '../backend.js'

export function letters(root, app) {
  let list = null
  const when = title => `${lang === 'de' ? 'Öffne, wenn' : 'Open when'} ${title}`
  const early = l => l.not_before && daysUntil(l.not_before, app.home.today) > 0
  const row = l => html`<li><button class="envelope ${l.opened_at ? 'open' : ''} ${l.mine ? 'mine' : ''}" data-id="${l.id}">
    <span class="flap" aria-hidden="true"></span><strong>${when(l.title)}</strong>
    <small>${l.opened_at ? t('letter_opened', { ago: ago(l.opened_at, lang) }) : early(l) ? t('letter_early', { date: longDay(l.not_before, lang) }) : t('letter_closed')}</small></button></li>`
  const show = () => {
    const got = list?.filter(l => !l.mine) ?? [], sent = list?.filter(l => l.mine) ?? []
    root.innerHTML = String(html`<header class="head"><h1>${t('letters')}</h1><button class="main" data-do="write">${t('letter_write')}</button></header>
      ${!list ? html`<p class="hint">${t('loading')}</p>` : !list.length ? html`<p class="hint">${t('letters_none')}</p>` : ''}
      ${got.length ? html`<h2>${t('letter_for')}</h2><ul class="mail">${got.map(row)}</ul>` : ''}
      ${sent.length ? html`<h2>${t('letter_yours')}</h2><ul class="mail">${sent.map(row)}</ul>` : ''}`)
  }
  const load = async () => { list = await api.letters(); if (root.isConnected) show() }
  const read = l => sheet(html`<article class="paper"><h2>${when(l.title)}</h2><div class="hand">${l.body}</div></article>
    <div class="row">${l.mine && !l.opened_at ? html`<button class="quiet" value="delete">${t('letter_delete')}</button>` : ''}<button class="main" value="">${t('close')}</button></div>`)

  async function write() {
    const v = await sheet(html`<h2>${t('letter_write')}</h2>
      <label>${t('letter_when')}<input name="title" maxlength="80" placeholder="${t('letter_when_hint')}" autocomplete="off"></label>
      <label>${t('letter_text')}<textarea class="hand" name="body" rows="8" maxlength="10000"></textarea></label>
      <label>${t('letter_from')}<input name="from" type="date" min="${app.home.today}"></label>
      <div class="row"><button class="quiet" value="">${t('cancel')}</button><button class="main" value="send">${t('letter_send')}</button></div>`, d => {
      const f = $('form', d)
      f.title.value = draft.title; f.body.value = draft.body; f.from.value = draft.from
      f.addEventListener('input', () => { draft = { title: f.title.value, body: f.body.value, from: f.from.value } })
      f.addEventListener('submit', ev => { if (ev.submitter?.value !== 'send') return; const gapIn = [f.title, f.body].find(x => !x.value.trim()); if (gapIn) { ev.preventDefault(); gapIn.focus() } })
    })
    if (v !== 'send') return
    await api.writeLetter(draft.title.trim(), draft.body.trim(), draft.from || null)
    draft = { title: '', body: '', from: '' }
    toast(t('letter_sent')); await load()
  }
  root.addEventListener('click', ev => app.attempt(async () => {
    if (ev.target.closest('[data-do=write]')) return write()
    const l = list?.find(x => x.id === ev.target.closest('[data-id]')?.dataset.id)
    if (!l) return
    if (!l.mine && !l.opened_at) {
      if (early(l)) return toast(t('letter_early', { date: longDay(l.not_before, lang) }))
      if (!await ask(t('letter_ask'), t('letter_open'))) return
      const opened = await api.openLetter(l.id)
      app.refresh().catch(() => {})
      load().catch(() => {})
      return read(opened)
    }
    if (await read(l) === 'delete' && await ask(t('letter_delete_sure'), t('letter_delete'))) { await api.deleteLetter(l.id); await load() }
  }))
  show(); app.attempt(load)
  return { update: () => load().catch(() => {}) }
}
// An unfinished letter survives closing the sheet by mistake.
let draft = { title: '', body: '', from: '' }
