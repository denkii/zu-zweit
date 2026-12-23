// Who is here, and when the other one was last here. Mutual: whoever hides it sees nothing either (the database takes care of that).
import { t, lang } from '../i18n.js'
import { html } from '../ui.js'
import { ago, whenIn } from '../day.js'
const FRESH = 100000 // the phone says "here" every half minute
// After the live connection has said goodbye, only a newer sign counts.
export const online = app => Boolean(app.home?.partner) && (app.peer || Boolean(app.last && Date.now() - Date.parse(app.last) < FRESH && Date.parse(app.last) > app.left))
export function seenText(app) {
  if (!app.home?.partner || app.showSeen === false) return ''
  if (online(app)) return t('o_on')
  if (!app.last) return ''
  return Date.now() - Date.parse(app.last) < 6 * 36e5 ? t('o_last', { when: ago(app.last, lang) }) : t('o_last', { when: whenIn(app.last, null, lang, app.look.clock === 'h12') })
}
// For places that always say something, also when nothing is shown.
export const seenAlways = app => seenLine(app) || html`<span class="seen"><i class="dot"></i>${t(app.showSeen === false ? 'o_hidden' : 'o_none', { name: app.name })}</span>`
export const seenLine = app => { const text = seenText(app); return text ? html`<span class="seen"><i class="dot ${online(app) ? 'on' : ''}"></i>${app.name} ${text}</span>` : '' }
