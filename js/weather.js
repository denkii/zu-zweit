// Weather and towns from Open-Meteo. It only ever gets rounded coordinates or the name that was searched for.
import { lang } from './i18n.js'
export const kindOf = c => c <= 1 ? 'clear' : c <= 3 ? 'cloud' : c === 45 || c === 48 ? 'fog' : c >= 95 && c <= 99 ? 'storm' : (c >= 71 && c <= 77) || c === 85 || c === 86 ? 'snow' : c >= 51 && c <= 82 ? 'rain' : 'cloud'
const round = n => Math.round(n * 10) / 10
export const place = r => ({ place: r.name, lat: round(r.latitude), lon: round(r.longitude), zone: r.timezone, more: [r.admin1, r.country].filter(Boolean).join(', ') })

export const hours = iso => { const m = /T(\d\d):(\d\d)/.exec(iso ?? ''); return m ? Number(m[1]) + Number(m[2]) / 60 : null }

const get = async url => { const res = await fetch(url, { referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(8000) }); if (!res.ok) throw new Error(String(res.status)); return res.json() }
const kept = new Map()
// { temp, kind, rise, set }, or null when there is no place or no weather. Asks at most every 20 minutes.
export async function weather(p) {
  if (p?.lat == null) return null
  const key = `${p.lat},${p.lon}`, old = kept.get(key)
  if (old && Date.now() - old.at < 12e5) return old.value
  try {
    const { current, daily } = await get(`https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}&current=temperature_2m,weather_code&daily=sunrise,sunset&timezone=auto&forecast_days=1`)
    const value = { temp: Math.round(current.temperature_2m), kind: kindOf(current.weather_code), rise: hours(daily?.sunrise?.[0]), set: hours(daily?.sunset?.[0]) }
    kept.set(key, { at: Date.now(), value })
    return value
  } catch { return old?.value ?? null }
}
export async function search(name) {
  const r = await get(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=6&language=${lang}`)
  return (r.results ?? []).filter(x => x.timezone).map(place)
}
