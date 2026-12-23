// Messages on this device. On an iPhone they only work for a site on the Home Screen.
import { api } from './backend.js'
const nav = globalThis.navigator
const isApple = () => /iPhone|iPad|iPod/.test(nav.userAgent) || (/Macintosh/.test(nav.userAgent) && nav.maxTouchPoints > 1)
const installed = () => matchMedia('(display-mode: standalone)').matches || nav.standalone === true
export const needsHome = () => isApple() && !installed()
const can = () => 'serviceWorker' in nav && 'PushManager' in globalThis && 'Notification' in globalThis
const current = async () => (await (await nav.serviceWorker.getRegistration())?.pushManager.getSubscription()) ?? null

// 'on', 'off', 'home' (put it on the Home Screen first), 'denied' or 'no'
export async function pushState() {
  if (needsHome()) return 'home'
  if (!can()) return 'no'
  if (Notification.permission === 'denied') return 'denied'
  return await current() ? 'on' : 'off'
}
// The question for permission has to come straight after the tap, so the key is fetched before.
export async function turnOn(key) {
  if (await Notification.requestPermission() !== 'granted') return 'denied'
  if (!key) return 'no'
  const reg = await nav.serviceWorker.ready
  const sub = (await reg.pushManager.getSubscription()) ?? await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key })
  await api.pushOn(sub.toJSON())
  return 'on'
}
export async function turnOff() {
  const sub = can() ? await current() : null
  if (!sub) return
  await api.pushOff(sub.endpoint)
  await sub.unsubscribe()
}
