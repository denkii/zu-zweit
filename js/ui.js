// Small helpers for building pages. html`` escapes everything that is not itself made with html``.
import { t } from './i18n.js'
class Safe { constructor(s) { this.s = s } toString() { return this.s } }
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const part = v => v == null || v === false ? '' : Array.isArray(v) ? v.map(part).join('') : v instanceof Safe ? v.s : esc(v)
export const html = (strings, ...values) => new Safe(strings.reduce((out, s, i) => out + part(values[i - 1]) + s))
export const $ = (sel, root = document) => root.querySelector(sel)

let timer
// act: { text, run } adds a button, for example to undo.
export function toast(text, act) {
  const el = $('#toast')
  el.replaceChildren(text)
  if (act) { const b = document.createElement('button'); b.textContent = act.text; b.onclick = () => { el.classList.remove('on'); act.run() }; el.append(b) } el.classList.add('on')
  clearTimeout(timer); timer = setTimeout(() => el.classList.remove('on'), act ? 6000 : 3500)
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
  today: icon('<circle cx="8.700" cy="12" r="5.200"/><circle cx="15.300" cy="12" r="5.200"/>'),
  letters: icon('<rect x="3" y="5.500" width="18" height="13" rx="3"/><path d="m4 7.500 6.700 5a2.200 2.200 0 0 0 2.600 0l6.700-5"/>'),
  diary: icon('<path d="m12 3.500 1.900 5.600 5.600 1.900-5.600 1.900L12 18.500l-1.900-5.600L4.500 11l5.600-1.900z"/><path d="M19 16.500v4M17 18.500h4"/>'),
  dates: icon('<path d="M4 7.500h16v3a1.800 1.800 0 0 0 0 3.500v3H4v-3a1.800 1.800 0 0 0 0-3.500z"/><path d="M12 15s-2.700-1.500-2.700-3.300A1.450 1.450 0 0 1 12 11a1.450 1.450 0 0 1 2.700.700C14.700 13.500 12 15 12 15z"/>'),
  us: icon('<path d="M12 19.500S4 15 4 9.300A4.300 4.300 0 0 1 12 7a4.300 4.300 0 0 1 8 2.300c0 5.700-8 10.200-8 10.200z"/>'),
  back: icon('<path d="m14.500 5.500-6.500 6.500 6.500 6.500"/>'), next: icon('<path d="m9.500 5.500 6.500 6.500-6.500 6.500"/>'),
  up: icon('<path d="M12 19V5.500M6 11.500l6-6 6 6"/>'),
  check: icon('<path d="m5.500 12.500 4.200 4.200 8.800-9.400"/>'), close: icon('<path d="m7 7 10 10M17 7 7 17"/>'),
  heart: icon('<path class="fill" d="M12 20S3.500 15.300 3.500 9.200A4.600 4.600 0 0 1 12 6.800a4.600 4.600 0 0 1 8.500 2.400C20.500 15.300 12 20 12 20z"/>'),
}
