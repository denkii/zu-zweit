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

// Sunrise and sunset as hours. Without weather (or where the sun does not set) an ordinary spring day.
const light = seen => seen?.rise != null && seen.set - seen.rise > 1 ? seen : { rise: 6.5, set: 20.5 }
export function sky(hour, seen) {
  const { rise, set } = light(seen)
  return hour < rise - .6 || hour > set + .6 ? 'night' : hour < rise + 1.2 ? 'dawn' : hour > set - 1.2 ? 'dusk' : 'day'
}
// Where sun or moon stands in a sky, in percent: it rises on the left and sets on the right.
export function sunAt(hour, seen) {
  const { rise, set } = light(seen), moon = sky(hour, seen) === 'night', day = set - rise + 1.2
  const part = moon ? ((hour - set - .6 + 24) % 24) / (24 - day) : (hour - rise + .6) / day
  const p = Math.min(1, Math.max(0, part))
  return { moon, x: Math.round(14 + p * 72), y: Math.round(58 - Math.sin(p * Math.PI) * 42) }
}
