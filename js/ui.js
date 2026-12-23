// Small helpers for building pages. html`` escapes everything that is not itself made with html``.
import { t } from './i18n.js'
class Safe { constructor(s) { this.s = s } toString() { return this.s } }
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const part = v => v == null || v === false ? '' : Array.isArray(v) ? v.map(part).join('') : v instanceof Safe ? v.s : esc(v)
export const html = (strings, ...values) => new Safe(strings.reduce((out, s, i) => out + part(values[i - 1]) + s))
export const $ = (sel, root = document) => root.querySelector(sel)

let timer
export function toast(text) {
  const el = $('#toast')
  el.textContent = text; el.classList.add('on')
  clearTimeout(timer); timer = setTimeout(() => el.classList.remove('on'), 3500)
}
// Shows a sheet and answers with the value of the button that closed it, or '' when dismissed.
export function sheet(content, ready) {
  const d = document.createElement('dialog')
  d.innerHTML = String(html`<form method="dialog">${content}</form>`)
  document.body.append(d)
  d.addEventListener('click', e => { if (e.target === d) d.close('') })
  // Enter in a field means the main button; the browser would take the first one, which cancels.
  d.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input') && !e.defaultPrevented) { e.preventDefault(); $('.main', d)?.click() } })
  return new Promise(done => {
    d.addEventListener('close', () => { const value = d.returnValue; d.remove(); done(value) }, { once: true })
    ready?.(d)
    d.showModal()
  })
}
export const ask = (text, yes) => sheet(html`<p class="ask">${text}</p><div class="row"><button class="quiet" value="">${t('cancel')}</button><button class="main" value="yes">${yes}</button></div>`).then(v => v === 'yes')

const icon = d => html`<svg viewBox="0 0 24 24" aria-hidden="true">${new Safe(d)}</svg>`
export const icons = {
  today: icon('<path d="M3 17c3-4 6-4 9 0s6 4 9 0"/><circle cx="12" cy="8" r="3.5"/>'),
  letters: icon('<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/>'),
  diary: icon('<path d="M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h12M9 8h6"/>'),
  us: icon('<circle cx="8.5" cy="9" r="3.2"/><circle cx="16" cy="9" r="3.2"/><path d="M2.5 19c.6-3.4 3-5 6-5s4.700 1.200 5.500 3.500M14 14.300c3.800-.9 6.800 1 7.500 4.700"/>'),
}
