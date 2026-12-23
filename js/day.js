// Dates and clocks. "Today" is one shared day for both, wherever the phones are.
export function dayIn(zone, at = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(at).map(x => [x.type, x.value]))
  return `${p.year}-${p.month}-${p.day}`
}
const noon = day => Date.parse(`${day}T12:00:00Z`)
export const daysUntil = (meet, today) => meet ? Math.round((noon(meet) - noon(today)) / 864e5) : null
export const dayNumber = day => Math.round((noon(day) - noon('2026-01-01')) / 864e5)

export function clock(zone, at = new Date()) {
  try { return new Intl.DateTimeFormat('de-CH', { timeZone: zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(at) } catch { return '' }
}
export const hourIn = (zone, at = new Date()) => { const [h, m] = clock(zone, at).split(':').map(Number); return Number.isFinite(h) ? h + m / 60 : 12 }

export function ago(iso, lang, now = new Date()) {
  const min = Math.floor((now - new Date(iso)) / 6e4)
  if (min < 1) return lang === 'de' ? 'gerade eben' : 'just now'
  const f = new Intl.RelativeTimeFormat(lang, { numeric: 'always' })
  return min < 60 ? f.format(-min, 'minute') : min < 1440 ? f.format(-Math.floor(min / 60), 'hour') : f.format(-Math.floor(min / 1440), 'day')
}
export const longDay = (day, lang) => new Intl.DateTimeFormat(lang === 'de' ? 'de-CH' : 'en-GB', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(noon(day)))

export const sky = hour => hour < 6 || hour >= 21 ? 'night' : hour < 9 ? 'dawn' : hour < 17 ? 'day' : 'dusk'
// Where sun or moon stands in a sky, in percent: it rises on the left at 6 and sets on the right at 21.
export function sunAt(hour) {
  const moon = hour < 6 || hour >= 21
  const part = moon ? ((hour + 3) % 24) / 9 : (hour - 6) / 15
  return { moon, x: Math.round(14 + part * 72), y: Math.round(58 - Math.sin(part * Math.PI) * 42) }
}
