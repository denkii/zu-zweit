// Movement, with GSAP. People who asked their phone for less motion get the end result at once.
let quiet = false, still = false
export const calm = () => quiet || matchMedia('(prefers-reduced-motion: reduce)').matches
// buzz: may the phone tremble a little. Both can be chosen on the page "App gestalten".
export const buzz = pattern => { if (!still) navigator.vibrate?.(pattern) }
export const gsap = globalThis.gsap
gsap?.defaults({ ease: 'power3.out', duration: .6 }); gsap?.config({ nullTargetWarn: false })
let lenis = null
export function moves({ calm: q, buzz: b }) {
  quiet = q; still = !b
  if (calm()) { lenis?.destroy(); lenis = null } else lenis ??= globalThis.Lenis ? new globalThis.Lenis({ autoRaf: true, lerp: .13, prevent: n => Boolean(n.closest?.('dialog, textarea')) }) : null
}
export const toTop = smooth => lenis ? lenis.scrollTo(0, { immediate: !smooth, force: true }) : scrollTo({ top: 0, behavior: smooth && !calm() ? 'smooth' : 'instant' })
// Cards settle out of the depth, once, when a page opens.
export function settle(els) {
  if (!gsap || calm() || !els.length) return
  // Stops when the page was drawn again meanwhile. To measure an element that is gone, GSAP puts it back for a moment, and an old radio button would then take the mark from the new one.
  const run = gsap.fromTo(els, { y: 34, scale: .965, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: .75, stagger: .055, ease: 'expo.out', clearProps: 'transform,opacity', onUpdate: () => { if ([...els].some(e => !e.isConnected)) run.kill() } })
}
// The lens of the tab bar moves like a drop: it stretches on the way and lands soft.
export function glide(lens, to, jump) {
  if (!lens || !to) return
  const x = to.offsetLeft, w = to.offsetWidth
  gsap?.killTweensOf(lens) // a glide that still runs would pull it back to the old place
  if (!gsap || calm() || jump) return gsap ? gsap.set(lens, { x, width: w, scaleX: 1, scaleY: 1 }) : Object.assign(lens.style, { transform: `translateX(${x}px)`, width: `${w}px` })
  gsap.to(lens, { x, width: w, duration: .62, ease: 'back.out(1.5)', overwrite: 'auto' })
  gsap.fromTo(lens, { scaleX: 1.24, scaleY: .82 }, { scaleX: 1, scaleY: 1, duration: .8, ease: 'elastic.out(1, .5)' })
}
// Pressing and holding, by finger or key. step(0..1) shows how far it is; done() runs once. A click made by a screen reader counts at once.
export function hold(el, ms, step, done) {
  let start = 0, raf = 0, over = false
  const stop = () => { cancelAnimationFrame(raf); if (start && !over) step(0); start = 0 }
  const finish = () => { if (over) return; over = true; cancelAnimationFrame(raf); step(1); done() }
  const run = now => { const p = Math.min(1, (now - start) / ms); step(p); if (p === 1) finish(); else raf = requestAnimationFrame(run) }
  const go = () => { if (over || start) return; start = performance.now(); raf = requestAnimationFrame(run) }
  el.addEventListener('pointerdown', e => { el.setPointerCapture?.(e.pointerId); go() })
  for (const x of ['pointerup', 'pointercancel', 'blur']) el.addEventListener(x, stop)
  el.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) go() } })
  el.addEventListener('keyup', stop)
  el.addEventListener('contextmenu', e => e.preventDefault())
  el.addEventListener('click', e => { if (e.detail === 0 && !e.pointerType) finish() })
  return { again() { over = false; start = 0; step(0) } }
}
