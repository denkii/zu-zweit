// Movement, with GSAP. People who asked their phone for less motion get the end result at once.
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
export const gsap = globalThis.gsap
gsap?.defaults({ ease: 'power3.out', duration: .6 }); gsap?.config({ nullTargetWarn: false })
const lenis = globalThis.Lenis && !calm() ? new globalThis.Lenis({ autoRaf: true, lerp: .13, prevent: n => Boolean(n.closest?.('dialog, textarea')) }) : null
export const toTop = smooth => lenis ? lenis.scrollTo(0, { immediate: !smooth, force: true }) : scrollTo({ top: 0, behavior: smooth && !calm() ? 'smooth' : 'instant' })
// Cards settle out of the depth, once, when a page opens.
export function settle(els) {
  if (!gsap || calm() || !els.length) return
  gsap.fromTo(els, { y: 34, scale: .965, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: .75, stagger: .055, ease: 'expo.out', clearProps: 'transform,opacity' })
}
// The lens of the tab bar moves like a drop: it stretches on the way and lands soft.
export function glide(lens, to, jump) {
  if (!lens || !to) return
  const x = to.offsetLeft, w = to.offsetWidth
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
