// "Star catcher": the same stars fall on both phones. A finger or the arrow keys move the cloud. Answers with the points.
const LONG = 25, MARGIN = .13
export function catcher(canvas, stars, { score, done }) {
  const x = canvas.getContext('2d'), still = stars.map(s => ({ ...s })), keys = {}
  let at = .5, to = .5, points = 0, start = 0, last = 0, raf = 0, over = false, flashes = [], W = 0, H = 0, s = 1
  const size = () => { s = Math.min(devicePixelRatio || 1, 2); W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * s; canvas.height = H * s }
  const star = (cx, cy, r, turn, color) => { x.fillStyle = color; x.beginPath(); for (let i = 0; i < 10; i++) { const a = turn + i * Math.PI / 5, q = i % 2 ? r * .45 : r; x.lineTo(cx + Math.sin(a) * q, cy - Math.cos(a) * q) } x.fill() }
  const cloud = (cx, cy) => { x.fillStyle = '#fff'; x.beginPath(); for (const [dx, dy, r] of [[-26, 4, 15], [-8, -6, 20], [14, -2, 17], [30, 6, 12]]) { x.moveTo(cx + dx + r, cy + dy); x.arc(cx + dx, cy + dy, r, 0, 7) } x.fill(); x.fillRect(cx - 34, cy - 4, 70, 22) }
  const move = e => { const r = canvas.getBoundingClientRect(); to = Math.min(.95, Math.max(.05, (e.clientX - r.left) / r.width)) }
  const key = e => { if (['ArrowLeft', 'ArrowRight'].includes(e.key)) { keys[e.key] = e.type === 'keydown'; e.preventDefault() } }
  function frame(now) {
    if (over) return
    if (!canvas.isConnected) return stop()
    start ||= now; const t = (now - start) / 1000, dt = Math.min(.05, (now - (last || now)) / 1000); last = now
    if (W !== canvas.clientWidth) size()
    to = Math.min(.95, Math.max(.05, to + ((keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0)) * dt * 1.3)); at += (to - at) * Math.min(1, dt * 16)
    x.setTransform(s, 0, 0, s, 0, 0); x.clearRect(0, 0, W, H)
    const floor = H - 34
    for (const o of still) {
      if (o.gone || t < o.at) continue
      const y = (t - o.at) * o.speed * H, px = o.x * W
      if (y > floor - 14 && y < floor + 16 && Math.abs(o.x - at) < Math.max(MARGIN, 42 / W)) { o.gone = true; points += o.gold ? 3 : 1; flashes.push({ x: px, y: floor - 22, t, text: o.gold ? '+3' : '+1' }); score(points); continue }
      if (y > H + 20) { o.gone = true; continue }
      star(px, y, o.gold ? 15 : 11, t * 2 + o.x * 9, o.gold ? '#ffcf4d' : '#fff3d6')
    }
    cloud(at * W, floor)
    x.font = '700 18px sans-serif'; x.textAlign = 'center'; flashes = flashes.filter(f => t - f.t < .7); for (const f of flashes) { x.globalAlpha = 1 - (t - f.t) / .7; x.fillStyle = '#ffd08a'; x.fillText(f.text, f.x, f.y - (t - f.t) * 46) } x.globalAlpha = 1
    x.fillStyle = 'rgb(255 255 255 / .22)'; x.fillRect(0, H - 4, W, 4); x.fillStyle = '#ffd08a'; x.fillRect(0, H - 4, W * Math.max(0, 1 - t / LONG), 4)
    if (t >= LONG) { stop(); return done(points) }
    raf = requestAnimationFrame(frame)
  }
  function stop() { over = true; cancelAnimationFrame(raf); removeEventListener('keydown', key); removeEventListener('keyup', key) }
  canvas.addEventListener('pointerdown', move); canvas.addEventListener('pointermove', move); addEventListener('keydown', key); addEventListener('keyup', key)
  size(); raf = requestAnimationFrame(frame)
  return { stop }
}
