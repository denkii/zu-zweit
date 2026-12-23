// Everything the site asks the server. js/demo.js offers the same functions without a server.
import { SUPABASE_URL, SUPABASE_KEY } from './config.js'
let client, me = null
// 42501 only counts as "a stranger" when our own function says so; the server also uses it while a sign-in is being renewed.
const known = e => /^[A-Z0-9]{5}$/.test(e.code ?? '') && (e.code !== '42501' || e.message === 'Not a member.')
const fail = error => { throw Object.assign(new Error(error.message), { code: known(error) ? error.code : 'offline' }) }
const call = async (fn, args) => { const { data, error } = await client.rpc(fn, args); if (error) fail(error); return data }
const box = () => client.storage.from('zz-photos')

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
export async function signOut() { for (const url of urls.values()) url.then(URL.revokeObjectURL, () => {}); urls.clear(); await client.auth.signOut({ scope: 'local' }) }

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
