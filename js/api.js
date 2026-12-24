// Everything the site asks the server. js/demo.js offers the same functions without a server.
import { SUPABASE_URL, SUPABASE_KEY } from './config.js'
let client, me = null
// 42501 only counts as "a stranger" when our own function says so; the server also uses it while a sign-in is being renewed.
const known = e => /^[A-Z0-9]{5}$/.test(e.code ?? '') && (e.code !== '42501' || e.message === 'Not a member.')
const fail = error => { throw Object.assign(new Error(error.message), { code: known(error) ? error.code : 'offline' }) }
const call = async (fn, args) => { const { data, error } = await client.rpc(fn, args); if (error) fail(error); return data }
const box = () => client.storage.from('zz-photos')

export const games = () => call('zz_games')
export const play = (game, no, step, data, last) => call('zz_play', { p_game: game, p_no: no, p_step: step, p_data: data, p_last: Boolean(last) })
export const again = (game, no) => call('zz_again', { p_game: game, p_no: no })
export const result = (game, no) => call('zz_result', { p_game: game, p_no: no })
export const cardAdd = (game, text) => call('zz_card_add', { p_game: game, p_text: text })
export const cardDelete = id => call('zz_card_delete', { p_id: id })
export const setDate = (at, text) => call('zz_date', { p_at: at, p_text: text })
export const here = show => call('zz_here', { p_show: show ?? null })

// true when somebody is signed in on this device. Only looks at what is saved here: without network nobody is signed out.
export async function start(onOut) {
  client = globalThis.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { storageKey: 'zu-zweit' } }) // own key: the learning app has the same web address
  client.auth.onAuthStateChange(event => { if (event === 'SIGNED_OUT') onOut() })
  try { return localStorage.getItem('zu-zweit') !== null } catch { return false }
}
export async function signIn(email, password) {
  const { error } = await client.auth.signInWithPassword({ email, password })
  return error ? (error.code === 'invalid_credentials' ? 'in_wrong' : 'offline') : null
}
export async function signOut() { for (const url of urls.values()) url.then(URL.revokeObjectURL, () => {}); urls.clear(); try { localStorage.removeItem('zz-shown'); localStorage.removeItem('zz-look') } catch { /* no storage, nothing to forget */ } await client.auth.signOut({ scope: 'local' }) }

export async function home() { const h = await call('zz_home'); me = h.me.id; return h }
export const answer = (day, q, text) => call('zz_answer', { p_day: day, p_q: q, p_text: text })
export const days = before => call('zz_days', { p_before: before })
export const saveMe = p => call('zz_save_me', { p })
export const meet = day => call('zz_meet', { p_day: day })
export const nudge = () => call('zz_nudge')
export const letters = () => call('zz_letters')
export const writeLetter = (title, body, from) => call('zz_write_letter', { p_title: title, p_body: body, p_from: from })
export const openLetter = id => call('zz_open_letter', { p_id: id })
export const deleteLetter = id => call('zz_delete_letter', { p_id: id })
export const pushKey = () => call('zz_push_key')
export const pushOn = ({ endpoint, keys }) => call('zz_push_on', { p_endpoint: endpoint, p_p256dh: keys.p256dh, p_auth: keys.auth })
export const pushOff = endpoint => call('zz_push_off', { p_endpoint: endpoint })

export const since = day => call('zz_since', { p_day: day })
export const stars = () => call('zz_stars')
export const plans = () => call('zz_plans')
export const planAdd = text => call('zz_plan_add', { p_text: text })
export const planDone = (id, done) => call('zz_plan_done', { p_id: id, p_done: done })
export const planDelete = id => call('zz_plan_delete', { p_id: id })
export const ask = (day, text) => call('zz_ask', { p_day: day, p_text: text })
export const admin = () => call('zz_admin')
// 'sent', or why not: 'ZZ003' (enough for today), 'not_configured', 'failed'
export async function sendMail(mail) {
  const { data, error } = await client.functions.invoke('zz-mail', { body: mail })
  if (!error) return data.code
  const code = (await error.context?.json?.().catch(() => null))?.code
  return code ?? 'offline'
}
// The live room of the two: who is there, where a finger touches the sky, and "look, something is new". Nothing of it is stored.
// where: the page somebody is on, only told inside a game. game: lights and lines of a game that both play.
export function live({ here, touch, news, game }) {
  let room = null, over = false, joined = false, where = '', shown = false
  const spot = m => { const p = m?.payload; touch(p && Number.isFinite(p.x) && Number.isFinite(p.y) ? { x: Math.min(1, Math.max(0, p.x)), y: Math.min(1, Math.max(0, p.y)) } : null) }
  const look = () => { if (joined) document.hidden || !(shown || where) ? room.untrack() : room.track({ where }) }
  client.realtime.setAuth().then(() => {
    if (over) return
    room = client.channel('zz:us', { config: { private: true, broadcast: { self: false }, presence: { key: me } } })
      .on('presence', { event: 'sync' }, () => { const other = Object.entries(room.presenceState()).filter(([k]) => k !== me).flatMap(([, v]) => v); here(other.length > 0, String(other.map(p => p.where).find(Boolean) ?? '').slice(0, 40)) })
      .on('broadcast', { event: 'touch' }, spot).on('broadcast', { event: 'news' }, () => news()).on('broadcast', { event: 'game' }, m => { if (m?.payload && typeof m.payload === 'object') game(m.payload) })
      .subscribe(state => { joined = state === 'SUBSCRIBED'; if (joined) look(); else here(false, '') })
  }).catch(() => {})
  document.addEventListener('visibilitychange', look)
  const say = (event, payload = {}) => { if (joined) room.send({ type: 'broadcast', event, payload }) }
  return { touch: p => say('touch', p ?? {}), news: () => say('news'), send: p => say('game', p), at(w, s) { if (w === where && s === shown) return; where = w; shown = s; look() }, stop() { over = true; joined = false; document.removeEventListener('visibilitychange', look); if (room) client.removeChannel(room) } }
}

export async function sendPhoto(day, blob, old) {
  const path = `${me}/${day}-${crypto.randomUUID()}.jpg`
  const { error } = await box().upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000' })
  if (error) fail(error)
  try {
    const entry = await call('zz_photo', { p_day: day, p_path: path })
    if (old) box().remove([old]).catch(() => {})
    return entry
  } catch (e) { box().remove([path]).catch(() => {}); throw e }
}
const urls = new Map()
export function photoUrl(path) {
  if (!urls.has(path)) urls.set(path, box().download(path).then(({ data, error }) => { if (error) fail(error); return URL.createObjectURL(data) }).catch(e => { urls.delete(path); throw e }))
  return urls.get(path)
}
