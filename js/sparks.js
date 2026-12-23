// Sparks, comets and fireworks above everything. The burst follows ClickSpark from React Bits (reactbits.dev), written anew.
import { calm } from './motion.js'
const WARM = ['#fff3d6', '#ffd08a', '#ff9db0', '#ffffff']
export function sparks(canvas) {
  const x = canvas.getContext('2d'), shapes = globalThis.Path2D ? { heart: new Path2D('M0 4C-5 1-5-3-2.500-3.500-1-3.800 0-2.500 0-1.800 0-2.500 1-3.800 2.500-3.500 5-3 5 1 0 4z'), star: new Path2D('M0-5 1.200-1.200 5 0 1.200 1.200 0 5-1.200 1.200-5 0-1.200-1.200z'), petal: new Path2D('M0-4.500C3-2 3 2 0 4.500-3 2-3-2 0-4.500z') } : {}
  const out = { shape: 'line' }; let bits = [], comets = [], last = 0, on = false, s = 1
  const size = () => { s = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * s; canvas.height = innerHeight * s }
  const start = () => { if (on) return; on = true; last = performance.now(); size(); requestAnimationFrame(frame) }
  function frame(now) {
    const dt = Math.min((now - last) / 1000, .05); last = now
    x.setTransform(s, 0, 0, s, 0, 0); x.clearRect(0, 0, innerWidth, innerHeight); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round'
    for (const c of comets) {
      c.t = Math.min(1, c.t + dt * 1000 / c.ms); const e = 1 - (1 - c.t) ** 2.2, q = v => { const u = 1 - v; return [u * u * c.a.x + 2 * u * v * c.m.x + v * v * c.b.x, u * u * c.a.y + 2 * u * v * c.m.y + v * v * c.b.y] }, [px, py] = q(e)
      for (let i = 0; i < 14; i++) { const [a, b] = q(Math.max(0, e - i * .013)); x.globalAlpha = (1 - i / 14) * .5; x.fillStyle = i < 4 ? '#fff6e4' : '#ffb07f'; x.beginPath(); x.arc(a, b, 5.5 * (1 - i / 15), 0, 7); x.fill() }
      if (Math.random() < .8) bits.push({ x: px, y: py, vx: (Math.random() - .5) * 46, vy: (Math.random() - .5) * 46, life: .7, all: .7, r: 1.3, g: 26, color: WARM[Math.random() * 4 | 0] })
      if (c.t === 1) c.done()
    }
    comets = comets.filter(c => c.t < 1)
    for (const b of bits) { b.life -= dt; b.vy += b.g * dt; b.vx *= 1 - dt * 1.5; b.vy *= 1 - dt * 1.5; b.x += b.vx * dt; b.y += b.vy * dt; const k = Math.max(0, b.life / b.all); x.globalAlpha = k; if (shapes[b.shape]) { x.save(); x.globalCompositeOperation = 'source-over'; x.fillStyle = b.color; x.translate(b.x, b.y); x.rotate(b.shape === 'heart' ? b.vx * .004 : b.x * .03); x.scale(.7 + k, .7 + k); x.fill(shapes[b.shape]); x.restore(); continue }
      x.strokeStyle = b.color; x.lineWidth = b.r * (.5 + k); x.beginPath(); x.moveTo(b.x, b.y); x.lineTo(b.x - b.vx * .045, b.y - b.vy * .045); x.stroke() }
    bits = bits.filter(b => b.life > 0)
    if (bits.length || comets.length) requestAnimationFrame(frame); else { on = false; x.clearRect(0, 0, innerWidth, innerHeight) }
  }
  const burst = (cx, cy, { count = 26, speed = 190, colors = WARM, life = .9, gravity = 120 } = {}) => {
    if (calm()) return
    for (let i = 0; i < count; i++) { const a = i / count * 6.283 + Math.random() * .25, v = speed * (.45 + Math.random() * .75), l = life * (.6 + Math.random() * .5); bits.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: l, all: l, r: 1.8, g: gravity, shape: out.shape, color: colors[i % colors.length] }) }
    start()
  }
  const comet = (a, b, ms = 1250) => calm() ? Promise.resolve() : new Promise(done => { comets.push({ a, b, m: { x: (a.x + b.x) / 2 + (b.x - a.x) * .1, y: Math.min(a.y, b.y) - 90 }, t: 0, ms, done }); start() })
  const fireworks = (n = 7) => { if (!calm()) for (let i = 0; i < n; i++) setTimeout(() => burst(innerWidth * (.15 + Math.random() * .7), innerHeight * (.08 + Math.random() * .3), { count: 54, speed: 250, life: 1.7, gravity: 70, colors: [['#ffd08a', '#fff'], ['#ff8fa6', '#ffe1e6'], ['#a9c8ff', '#fff']][i % 3] }), i * 420) }
  return Object.assign(out, { burst, comet, fireworks })
}
