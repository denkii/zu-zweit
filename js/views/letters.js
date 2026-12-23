import { t, lang } from '../i18n.js'
import { html, $, ask, sheet, toast, icons } from '../ui.js'
import { ago, daysUntil, longDay, shortDay } from '../day.js'
import { settle, gsap, calm, hold } from '../motion.js'
import { api } from '../backend.js'

const when = title => `${lang === 'de' ? 'Öffne, wenn' : 'Open when'} ${title}`
const wax = html`<svg viewBox="0 0 64 64" aria-hidden="true"><path class="wax" d="M32 3c6-1 9 3 14 5s9 4 10 10 5 8 5 14-3 9-5 14-4 9-10 10-8 5-14 5-9-3-14-5-9-4-10-10-5-8-5-14 3-9 5-14 4-9 10-10 8-5 14-5z"/><circle class="dent" cx="32" cy="32" r="19"/><path class="heart" d="M32 43S21 37 21 29a6 6 0 0 1 11-3.200A6 6 0 0 1 43 29c0 8-11 14-11 14z"/></svg>`

export function letters(root, app) {
  let list = null, first = true
  const early = l => l.not_before && daysUntil(l.not_before, app.home.today) > 0
  const row = l => html`<li><button class="envelope ${l.opened_at ? 'open' : ''} ${l.mine ? 'mine' : ''} ${!l.mine && early(l) ? 'early' : ''}" data-id="${l.id}">
    <span class="flap" aria-hidden="true"></span>${l.opened_at ? '' : html`<span class="wax-spot">${wax}</span>`}<strong>${when(l.title)}</strong>
    <small>${l.opened_at ? t('letter_opened', { ago: ago(l.opened_at, lang) }) : early(l) ? t('letter_early', { date: longDay(l.not_before, lang) }) : t('letter_closed')}</small></button></li>`
  const show = () => {
    const got = list?.filter(l => !l.mine) ?? [], sent = list?.filter(l => l.mine) ?? []
    root.innerHTML = String(html`<header class="head"><h1>${t('letters')}</h1><button class="main" data-do="write">${t('letter_write')}</button></header>
      ${!list ? html`<p class="hint">${t('loading')}</p>` : !list.length ? html`<p class="card">${t('letters_none')}</p>` : ''}
      ${got.length ? html`<h2 class="over">${t('letter_for')}</h2><ul class="mail">${got.map(row)}</ul>` : ''}
      ${sent.length ? html`<h2 class="over">${t('letter_yours')}</h2><ul class="mail">${sent.map(row)}</ul>` : ''}`)
    if (list && first) { first = false; settle([...root.querySelectorAll('.mail li')].slice(0, 6)) }
  }
  const load = async () => { list = await api.letters(); if (root.isConnected) show() }
  const read = l => sheet(html`<article class="paper"><h2>${when(l.title)}</h2><div class="hand">${l.body}</div></article>
    <div class="row">${l.mine && !l.opened_at ? html`<button class="quiet" value="delete">${t('letter_delete')}</button>` : ''}<button class="main" value="">${t('close')}</button></div>`)

  // Holding the seal breaks it. Only then does the server open the letter; answers with the open letter, or null when closed again.
  const unseal = l => new Promise((done, fail) => {
    const d = document.createElement('dialog')
    d.className = 'unseal'
    d.innerHTML = String(html`<div class="stage"><div class="env"><span class="inside"></span><span class="sheet-in"></span><span class="front"></span><span class="lid"></span>
      <button class="seal" aria-label="${t('letter_seal')}"><svg class="ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" pathLength="100"/></svg><span class="half a">${wax}</span><span class="half b">${wax}</span></button></div>
      <h2>${when(l.title)}</h2><p class="hint">${t('letter_hold')}</p><button class="quiet" data-close>${t('cancel')}</button></div>`)
    let result = null, broken = false
    const seal = $('.seal', d), ring = $('.ring circle', d)
    d.addEventListener('click', e => { if ((e.target === d || e.target.closest('[data-close]')) && !broken) d.close() })
    d.addEventListener('cancel', e => { if (broken) e.preventDefault() })
    d.addEventListener('close', () => { d.remove(); done(result) })
    const press = hold(seal, 950, p => { ring.style.strokeDashoffset = 100 - p * 100; seal.style.setProperty('--p', p); if (p > .55 && !calm()) seal.style.translate = `${(Math.random() - .5) * p * 3}px ${(Math.random() - .5) * p * 3}px` }, async () => {
      broken = true; seal.style.translate = ''
      try { result = await api.openLetter(l.id) } catch (e) { broken = false; press.again(); d.close(); return fail(e) }
      const r = seal.getBoundingClientRect()
      d.append(app.sparkCanvas); app.sparks.burst(r.left + r.width / 2, r.top + r.height / 2, { count: 40, colors: ['#ff8fa6', '#c8385a', '#ffd9c2'] }); navigator.vibrate?.(40)
      if (gsap && !calm()) await gsap.timeline()
        .to($('.ring', d), { opacity: 0, duration: .15 }, 0).to($('.half.a', d), { x: -46, y: 60, rotation: -48, opacity: 0, duration: .75, ease: 'power2.in' }, 0).to($('.half.b', d), { x: 50, y: 66, rotation: 40, opacity: 0, duration: .75, ease: 'power2.in' }, .04)
        .to($('.lid', d), { rotationX: 180, duration: .75, ease: 'power2.inOut' }, .3).set($('.lid', d), { zIndex: -1 }, .68).to($('.sheet-in', d), { y: '-72%', duration: .85, ease: 'expo.out' }, .95)
        .to([$('h2', d), $('.hint', d), $('.quiet', d)], { opacity: 0, duration: .3 }, .3).to($('.stage', d), { y: 40, scale: 1.06, opacity: 0, duration: .4, ease: 'power2.in' }, 1.65)
      document.body.append(app.sparkCanvas); d.close()
    })
    document.body.append(d); d.showModal()
    if (gsap && !calm()) gsap.from($('.env', d), { y: 70, rotation: -4, scale: .86, opacity: 0, duration: .8, ease: 'back.out(1.4)' })
  })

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
    toast(t('letter_sent')); app.tell(); await load()
  }
  root.addEventListener('click', ev => app.attempt(async () => {
    if (ev.target.closest('[data-do=write]')) return write()
    const l = list?.find(x => x.id === ev.target.closest('[data-id]')?.dataset.id)
    if (!l) return
    if (!l.mine && !l.opened_at) {
      if (early(l)) return toast(t('letter_early', { date: shortDay(l.not_before, lang) }))
      const opened = await unseal(l)
      if (!opened) return
      app.tell(); app.refresh().catch(() => {}); load().catch(() => {})
      return read(opened)
    }
    if (await read(l) === 'delete' && await ask(t('letter_delete_sure'), t('letter_delete'))) { await api.deleteLetter(l.id); app.tell(); await load() }
  }))
  show(); app.attempt(load)
  return { update: () => load().catch(() => {}) }
}
// An unfinished letter survives closing the sheet by mistake.
let draft = { title: '', body: '', from: '' }
