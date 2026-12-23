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
// [time, half of the day], for example ['20:15', ''] or ['8:15', 'PM'].
export function timeText(zone, h12, at = new Date()) {
  if (!h12) return [clock(zone, at), '']
  try { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: zone, hour: 'numeric', minute: '2-digit', hour12: true }).formatToParts(at).map(x => [x.type, x.value])); return [`${p.hour}:${p.minute}`, p.dayPeriod] } catch { return ['', ''] }
}
// Day and time, for example "Freitag, 26. Dezember, 20:00". Without a zone it is the time of this phone.
export function whenIn(iso, zone, lang, h12) {
  const o = { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', ...(h12 ? { hour: 'numeric', hour12: true } : { hourCycle: 'h23' }), ...(zone ? { timeZone: zone } : {}) }
  try { return new Intl.DateTimeFormat(lang === 'de' ? 'de-CH' : 'en-GB', o).format(new Date(iso)) } catch { return '' }
}
export const hourIn = (zone, at = new Date()) => { const [h, m] = clock(zone, at).split(':').map(Number); return Number.isFinite(h) ? h + m / 60 : 12 }

export function ago(iso, lang, now = new Date()) {
  const min = Math.floor((now - new Date(iso)) / 6e4)
  if (min < 1) return lang === 'de' ? 'gerade eben' : 'just now'
  const f = new Intl.RelativeTimeFormat(lang, { numeric: 'always' })
  return min < 60 ? f.format(-min, 'minute') : min < 1440 ? f.format(-Math.floor(min / 60), 'hour') : f.format(-Math.floor(min / 1440), 'day')
}
export const longDay = (day, lang) => new Intl.DateTimeFormat(lang === 'de' ? 'de-CH' : 'en-GB', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(noon(day)))

export const shortDay = (day, lang) => new Intl.DateTimeFormat(lang === 'de' ? 'de-CH' : 'en-GB', { timeZone: 'UTC', day: 'numeric', month: 'long' }).format(new Date(noon(day)))
export const plus = (day, n) => new Date(noon(day) + n * 864e5).toISOString().slice(0, 10)
// How near the day is, from 0 (far) to 1 (today). The two drops and the two skies grow together by it.
export const closeness = days => days == null || days < 0 ? 0 : days === 0 ? 1 : .86 * Math.exp(-days / 24)
// Days together, and the next day worth a small feast: a round number or a year.
export function together(since, today) {
  if (!since) return null
  const days = daysUntil(today, since), step = days < 1000 ? 100 : 500, round = (Math.floor(days / step) + 1) * step
  const [y, m, d] = since.split('-').map(Number)
  let years = Number(today.slice(0, 4)) - y, year
  do { const last = new Date(Date.UTC(y + years, m, 0)).getUTCDate(); year = `${y + years}-${String(m).padStart(2, '0')}-${String(Math.min(d, last)).padStart(2, '0')}`; if (year > today && years > 0) break; years++ } while (years < 200)
  const at = plus(since, round)
  return { days, next: year <= at ? { years, day: year } : { count: round, day: at } }
}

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
