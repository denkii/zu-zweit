import { t, lang } from '../i18n.js'
import { html } from '../ui.js'
import { longDay } from '../day.js'
import { questionBlock, photoBlock, showPhotos, listen } from '../entry.js'
import { api } from '../backend.js'

export function diary(root, app) {
  let list = null, more = false
  const day = e => html`<article class="day"><h2>${longDay(e.day, lang)}</h2>
    ${e.q !== null ? questionBlock(e, app.name) : ''}${e.photo.mine || e.photo.theirs_in ? photoBlock(e, app.name) : ''}</article>`
  const show = () => {
    root.innerHTML = String(html`<header class="head"><h1>${t('diary')}</h1></header>
      ${!list ? html`<p class="hint">${t('loading')}</p>` : !list.length ? html`<p class="hint">${t('diary_none')}</p>` : list.map(day)}
      ${more ? html`<button class="soft" data-do="more">${t('diary_more')}</button>` : ''}`)
    showPhotos(root)
  }
  const load = async before => { const got = await api.days(before); list = before ? [...list, ...got] : got; more = got.length === 20; if (root.isConnected) show() }
  listen(root, { attempt: app.attempt, find: d => list.find(e => e.day === d), changed: e => { list = list.map(x => x.day === e.day ? e : x); if (root.isConnected) show() } })
  root.addEventListener('click', ev => { if (ev.target.closest('[data-do=more]')) app.attempt(() => load(list.at(-1).day)) })
  show(); app.attempt(() => load(null))
  return {}
}
