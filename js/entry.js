// The question and the photos of one day, used on the start page and in the diary.
import { t, lang } from './i18n.js'
import { html, $, toast } from './ui.js'
import { QUESTIONS, questionFor } from './questions.js'
import { api } from './backend.js'
import { shrink } from './photo.js'

const flipped = new Set(), writing = new Set(), drafts = new Map(), busy = new Set()
const other = () => lang === 'de' ? 'en' : 'de'
const numberOf = e => e.q ?? questionFor(e.day)

const says = (who, text, side) => html`<figure class="says ${side}"><blockquote>${text}</blockquote><figcaption>${who}</figcaption></figure>`

export function questionBlock(e, name) {
  const q = QUESTIONS[numberOf(e)] ?? QUESTIONS[0], a = e.answer, both = a.mine && a.theirs
  const open = !both && (!a.mine || writing.has(e.day))
  return html`<div class="question" data-day="${e.day}">
    <h3>${q[flipped.has(e.day) ? other() : lang]}</h3>
    <button class="link" data-do="flip">${t(flipped.has(e.day) ? 'own_lang' : 'other_lang')}</button>
    ${both ? html`${says(t('you'), a.mine, 'mine')}${says(name, a.theirs, 'theirs')}`
    : open ? html`<p class="hint ${a.theirs_in ? 'turn' : ''}">${t(a.theirs_in ? 'q_waiting' : 'q_first', { name })}</p>
      <label class="sr" for="a-${e.day}">${t('answer')}</label>
      <textarea id="a-${e.day}" rows="3" maxlength="2000" placeholder="${t('answer')}">${drafts.get(e.day) ?? a.mine ?? ''}</textarea>
      <button class="main" data-do="answer">${t('send')}</button>`
    : html`${says(t('you'), a.mine, 'mine')}<p class="hint">${t('q_sent', { name })}</p><button class="link" data-do="edit">${t('change')}</button>`}
  </div>`
}

export function photoBlock(e, name) {
  const p = e.photo, both = p.mine && p.theirs, wait = busy.has(e.day)
  const frame = (path, alt) => html`<button class="frame" data-do="zoom" data-path="${path}" aria-label="${alt}"><img data-photo="${path}" alt="${alt}"></button>`
  return html`<div class="photos" data-day="${e.day}">
    <div class="pair">${p.mine ? frame(p.mine, t('photo_mine')) : html`<div class="frame blank"></div>`}
      ${p.theirs ? frame(p.theirs, t('photo_alt', { name })) : html`<div class="frame blank ${p.theirs_in ? 'covered' : ''}"></div>`}</div>
    ${both ? '' : html`<p class="hint ${p.theirs_in ? 'turn' : ''}">${t(wait ? 'photo_loading' : p.mine ? 'photo_sent' : p.theirs_in ? 'photo_waiting' : 'photo_first', { name })}</p>
    <label class="${p.mine ? 'link' : 'soft'} pick">${t(p.mine ? 'photo_change' : 'photo_add')}<input type="file" accept="image/*" ${wait ? 'disabled' : ''}></label>`}
  </div>`
}

export function showPhotos(root) {
  for (const img of root.querySelectorAll('img[data-photo]')) api.photoUrl(img.dataset.photo).then(url => { img.src = url }, () => img.closest('.frame')?.classList.add('blank'))
}

// One listener for a whole page. find(day) gives the entry, changed(entry) shows the new one.
export function listen(root, { find, changed, attempt }) {
  root.addEventListener('input', ev => { if (ev.target.matches('.question textarea')) drafts.set(ev.target.closest('[data-day]').dataset.day, ev.target.value) })
  root.addEventListener('change', ev => attempt(async () => {
    if (!ev.target.matches('.photos input[type=file]') || !ev.target.files[0]) return
    const { day } = ev.target.closest('[data-day]').dataset
    let blob
    try { blob = await shrink(ev.target.files[0]) } catch { return toast(t('photo_bad')) }
    const e = find(day)
    busy.add(day); changed(e)
    try { changed(await api.sendPhoto(day, blob, e.photo.mine)) } finally { busy.delete(day); changed(find(day)) }
  }))
  root.addEventListener('click', ev => attempt(async () => {
    const b = ev.target.closest('[data-do]'), day = b?.closest('[data-day]')?.dataset.day
    if (!day) return
    const what = b.dataset.do
    if (what === 'flip') { flipped.has(day) ? flipped.delete(day) : flipped.add(day); changed(find(day)) }
    if (what === 'edit') { writing.add(day); changed(find(day)); $(`#a-${day}`)?.focus() }
    if (what === 'zoom') {
      const d = document.createElement('dialog')
      d.className = 'zoom'
      d.innerHTML = String(html`<img alt="${b.getAttribute('aria-label')}"><button class="soft">${t('close')}</button>`)
      $('img', d).src = await api.photoUrl(b.dataset.path)
      d.addEventListener('click', () => d.close()); d.addEventListener('close', () => d.remove())
      document.body.append(d); d.showModal()
    }
    if (what === 'answer') {
      const text = $(`#a-${day}`).value.trim()
      if (!text) return $(`#a-${day}`).focus()
      b.disabled = true
      try {
        const e = await api.answer(day, numberOf(find(day)), text)
        drafts.delete(day); writing.delete(day); changed(e)
      } finally { b.disabled = false }
    }
  }))
}
