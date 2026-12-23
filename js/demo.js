// The trial version: the same rules as the database, kept in memory only. Invented people.
import { dayIn, daysUntil } from './day.js'
const zone = 'Europe/Zurich', wait = ms => new Promise(r => setTimeout(r, ms)), copy = structuredClone
const today = () => dayIn(zone), shift = n => new Date(Date.parse(`${today()}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
const fail = code => { throw Object.assign(new Error(code), { code }) }
const empty = new URLSearchParams(globalThis.location?.search).has('empty')
const past = min => new Date(Date.now() - min * 6e4).toISOString()

const S = empty ? {
  meet: null, me: { id: 'me', name: '', lang: 'de', mood: null, place: null, zone: null }, partner: null, days: {}, letters: [], got: [], sent: [],
} : {
  meet: shift(23), got: [past(12), past(190)], sent: [past(300)],
  me: { id: 'me', name: 'Alex', lang: 'de', mood: 'tired', mood_at: past(50), place: 'Zürich', lat: 47.4, lon: 8.5, zone },
  partner: { name: 'Kim', lang: 'en', mood: 'happy', mood_at: past(20), place: 'Tokio', lat: 35.7, lon: 139.7, zone: 'Asia/Tokyo' },
  days: {
    [today()]: { q: 0, theirs: 'Eine alte Frau hat mir im Zug ihre halbe Mandarine geschenkt. Einfach so!', photo: { theirs: 'demo:1' } },
    [shift(-1)]: { q: 10, mine: 'Zusammen aufwachen und erst um elf frühstücken.', theirs: 'Flohmarkt, dann Pizza auf dem Boden, weil wir immer noch keinen Tisch haben.', photo: { mine: 'demo:2', theirs: 'demo:3' } },
    [shift(-3)]: { q: 47, theirs: 'Das verrate ich dir, wenn du geantwortet hast.', photo: {} },
  },
  letters: [
    { id: 'l1', title: 'du mich vermisst', mine: false, not_before: null, created_at: past(3000), opened_at: null, text: 'Hey du.\n\nMach die Augen kurz zu. Denk an die Bank am See, an den viel zu heissen Tee und daran, wie wir den Bus verpasst haben und es uns egal war.\n\nIch bin gleich wieder da.\n\nKim' },
    { id: 'l2', title: 'du Geburtstag hast', mine: false, not_before: shift(40), created_at: past(9000), opened_at: null, text: 'Alles Gute!' },
    { id: 'l3', title: 'dein Tag schlecht war', mine: true, not_before: null, created_at: past(12000), opened_at: past(700), text: 'Morgen ist ein neuer Tag. Und ich bin auf deiner Seite.' },
  ],
}
const entry = day => {
  const d = S.days[day] ?? {}, p = d.photo ?? {}
  return { day, q: d.q ?? null,
    answer: { mine: d.mine ?? null, theirs_in: Boolean(d.theirs), theirs: d.mine ? d.theirs ?? null : null },
    photo: { mine: p.mine ?? null, theirs_in: Boolean(p.theirs), theirs: p.mine ? p.theirs ?? null : null } }
}
const letter = ({ text, ...l }) => ({ ...l, body: l.mine || l.opened_at ? text : null })

export const start = async () => true
export const signIn = async () => null
export const signOut = async () => location.reload()
export async function home() {
  await wait(60)
  return copy({ today: today(), zone, meet: S.meet, me: S.me, partner: S.partner, day: entry(today()),
    letters_new: S.letters.filter(l => !l.mine && !l.opened_at && !(l.not_before > today())).length,
    thoughts: { got: S.got.length, sent: S.sent.length, got_at: S.got[0] ?? null } })
}
export async function answer(day, q, text) {
  await wait(250)
  const d = (S.days[day] ??= { photo: {} })
  if (d.mine && d.theirs) fail('ZZ001')
  d.mine = text.trim(); d.q ??= q
  return entry(day)
}
export async function sendPhoto(day, blob) {
  await wait(500)
  const d = (S.days[day] ??= {}), p = (d.photo ??= {})
  if (p.mine && p.theirs) fail('ZZ001')
  p.mine = URL.createObjectURL(blob)
  return entry(day)
}
export async function photoUrl(path) {
  if (!path.startsWith('demo:')) return path
  const c = document.createElement('canvas'), x = c.getContext('2d'), look = { 'demo:1': ['#f7c59f', '#6d5ba8', 60], 'demo:2': ['#a9d6f5', '#3f7d6b', 35], 'demo:3': ['#2a2f66', '#e58a7b', 75] }[path]
  c.width = 600; c.height = 750
  const g = x.createLinearGradient(0, 0, 0, 750); g.addColorStop(0, look[0]); g.addColorStop(1, look[1]); x.fillStyle = g; x.fillRect(0, 0, 600, 750)
  x.fillStyle = '#fff8'; x.beginPath(); x.arc(420, 750 * look[2] / 200, 46, 0, 7); x.fill()
  x.fillStyle = '#1f244099'; x.beginPath(); x.moveTo(0, 750); x.lineTo(0, 560); x.quadraticCurveTo(200, 430, 380, 580); x.quadraticCurveTo(500, 660, 600, 540); x.lineTo(600, 750); x.fill()
  return c.toDataURL('image/jpeg')
}
export async function days(before) { await wait(80); return Object.keys(S.days).filter(d => !before || d < before).sort().reverse().map(entry).filter(e => e.q !== null || e.photo.mine || e.photo.theirs_in) }
export async function saveMe(p) { Object.assign(S.me, p, 'mood' in p ? { mood_at: past(0) } : {}) }
export async function meet(day) { S.meet = day }
export async function nudge() { if (S.sent[0] > past(1)) return false; S.sent.unshift(past(0)); return true }
export async function letters() { await wait(80); return copy(S.letters.map(letter)) }
export async function writeLetter(title, body, from) { S.letters.unshift({ id: crypto.randomUUID(), title, mine: true, not_before: from, created_at: past(0), opened_at: null, text: body }) }
export async function openLetter(id) {
  const l = S.letters.find(x => x.id === id && !x.mine) ?? fail('22023')
  if (!l.opened_at && l.not_before && daysUntil(l.not_before, today()) > 0) fail('ZZ002')
  l.opened_at ??= past(0)
  return letter(l)
}
export async function deleteLetter(id) { const i = S.letters.findIndex(l => l.id === id && l.mine && !l.opened_at); if (i < 0) fail('22023'); S.letters.splice(i, 1) }
export const pushKey = async () => null
export const pushOn = async () => {}
export const pushOff = async () => {}
