// The trial version: the same rules as the database, kept in memory only. Invented people.
import { dayIn, daysUntil } from './day.js'
import { gameTable } from './demo-dates.js'
const zone = 'Europe/Zurich', wait = ms => new Promise(r => setTimeout(r, ms)), copy = structuredClone
const today = () => dayIn(zone), shift = n => new Date(Date.parse(`${today()}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
const fail = code => { throw Object.assign(new Error(code), { code }) }
const empty = new URLSearchParams(globalThis.location?.search).has('empty')
const past = min => new Date(Date.now() - min * 6e4).toISOString()

const S = empty ? {
  meet: null, since: null, plans: [], mails: [], asks: {}, me: { id: 'me', name: '', admin: true, lang: 'de', mood: null, place: null, zone: null }, partner: null, days: {}, letters: [], got: [], sent: [],
} : {
  meet: shift(23), since: shift(-611), asks: { [shift(2)]: 'Welches Lied gehört nur uns?' }, mails: [{ subject: 'Ein Brief wartet auf dich', to_me: false, at: past(1500), state: 'sent' }],
  plans: [{ id: 'p1', text: 'Nordlichter sehen', mine: true, done_at: null }, { id: 'p2', text: 'Zusammen Ramen kochen', mine: false, done_at: null }, { id: 'p3', text: 'Eine Nacht im Zelt', mine: true, done_at: past(90000) }],
  got: [past(12), past(190)], sent: [past(300)],
  me: { id: 'me', name: 'Alex', admin: true, lang: 'de', mood: 'tired', mood_at: past(50), place: 'Zürich', lat: 47.4, lon: 8.5, zone },
  partner: { name: 'Kim', lang: 'en', mood: 'hopeful', mood_note: 'Morgen kommt dein Paket an', mood_at: past(20), seal: { wax: 'violet', sign: 'moon' }, place: 'Tokio', lat: 35.7, lon: 139.7, zone: 'Asia/Tokyo' },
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
  return { day, q: d.q ?? null, ask: S.asks[day] ?? null,
    answer: { mine: d.mine ?? null, theirs_in: Boolean(d.theirs), theirs: d.mine ? d.theirs ?? null : null },
    photo: { mine: p.mine ?? null, theirs_in: Boolean(p.theirs), theirs: p.mine ? p.theirs ?? null : null } }
}
const letter = ({ text, ...l }) => ({ ...l, body: l.mine || l.opened_at ? text : null })

export const start = async () => true
export const signIn = async () => null
export const signOut = async () => location.reload()
export async function home() {
  await wait(60)
  return copy({ today: today(), zone, meet: S.meet, since: S.since, date: S.date ?? null, me: S.me, partner: S.partner, day: entry(today()),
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
export async function saveMe({ note, face, ...p }) { Object.assign(S.me, copy(p), 'mood' in p ? { mood_at: past(0), mood_note: p.mood ? note ?? null : null, mood_face: p.mood === 'own' ? face : null } : {}) }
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
export async function since(day) { S.since = day }
export async function stars() {
  const real = Object.keys(S.days).map(day => { const d = S.days[day], p = d.photo ?? {}; return { day, level: Math.max(+Boolean(d.mine) + +Boolean(d.theirs), +Boolean(p.mine) + +Boolean(p.theirs)) } })
  const older = empty ? [] : Array.from({ length: 70 }, (_, i) => i + 4).filter(i => i % 9 !== 5).map(i => ({ day: shift(-i), level: i % 7 === 3 ? 1 : 2 }))
  return [...older, ...real].filter(s => s.level).sort((a, b) => a.day < b.day ? -1 : 1)
}
export async function plans() { return copy(S.plans) }
export async function planAdd(text) { S.plans.unshift({ id: crypto.randomUUID(), text: text.trim(), mine: true, done_at: null }) }
export async function planDone(id, done) { S.plans.find(p => p.id === id).done_at = done ? past(0) : null; S.plans.sort((a, b) => Boolean(a.done_at) - Boolean(b.done_at)) }
export async function planDelete(id) { S.plans = S.plans.filter(p => p.id !== id) }
export async function ask(day, text) { if (S.days[day]?.theirs || S.days[day]?.mine) fail('ZZ001'); if (text) S.asks[day] = text.trim(); else delete S.asks[day] }
export async function admin() {
  const days = Object.values(S.days), count = f => days.filter(f).length
  return copy({ people: [
    { name: S.me.name, me: true, lang: S.me.lang, devices: 1, answers: count(d => d.mine), photos: count(d => d.photo?.mine), letters: S.letters.filter(l => l.mine).length, thoughts: S.sent.length },
    ...S.partner ? [{ name: S.partner.name, me: false, lang: S.partner.lang, devices: 2, answers: count(d => d.theirs), photos: count(d => d.photo?.theirs), letters: S.letters.filter(l => !l.mine).length, thoughts: S.got.length }] : [],
  ], asks: Object.keys(S.asks).sort().map(day => ({ day, ask: S.asks[day], open: true })), mails: S.mails, mails_left: 20 - S.mails.length })
}
export async function sendMail({ toMe, subject }) { await wait(500); S.mails.unshift({ subject, to_me: toMe, at: past(0), state: 'sent' }); return 'sent' }
const table = gameTable({ alone: empty, monday: () => shift(-((new Date(`${today()}T12:00:00Z`).getUTCDay() + 6) % 7)) })
export const { games, play, again, result, cardAdd, cardDelete } = table
export async function setDate(at, text) { S.date = at ? { at, text } : null }
let shown = true
export async function here(show) { shown = show ?? shown; return { show: shown, seen: shown && S.partner ? past(peer ? 0 : 7) : null } }
let peer = false
// The invented partner comes by after a moment, answers a finger with their own, and follows into every game.
export function live({ here, touch, news, game }) {
  if (!S.partner) return { touch() {}, news() {}, send() {}, at() {}, stop() {} }
  let timer, where = '', then = setTimeout(() => { peer = true; here(true, where) }, 1800), walk
  const off = table.connect(news, game)
  return { touch(p) { if (!p) { clearTimeout(timer); timer = null; return setTimeout(() => touch(null), 500) } timer ??= setTimeout(() => touch({ x: 1 - p.x, y: p.y }), 1100) }, news() {}, send: table.hear,
    at(w) { if (w === where) return; where = w; clearTimeout(walk); walk = setTimeout(() => { if (peer) here(true, w) }, 900) }, stop() { off(); peer = false; clearTimeout(timer); clearTimeout(then); clearTimeout(walk) } }
}
export const pushKey = async () => null
export const pushOn = async () => {}
export const pushOff = async () => {}
