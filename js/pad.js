// A small canvas to draw on, for "Guess my drawing" and "Paint together". Places are saved from 0 to 1000, so a picture fits every phone.
export const INKS = ['#1f2440', '#c8385a', '#e8862e', '#f2c230', '#2f7a55', '#2f62d0', '#7a45c9', '#ffffff']
const LIMIT = 5200 // points in one picture
const fine = n => Number.isFinite(n) ? Math.min(1000, Math.max(0, Math.round(n))) : 0
export const cleanLine = l => ({ c: INKS.includes(l?.c) ? l.c : INKS[0], w: l?.w === 3 ? 3 : l?.w === 1 ? 1 : 2, p: Array.isArray(l?.p) ? l.p.slice(0, 2 * LIMIT).map(fine) : [] })
export const cleanLines = list => Array.isArray(list) ? list.slice(0, 600).map(cleanLine) : []

export function pad(canvas, { on, lines = [] } = {}) {
  const x = canvas.getContext('2d'), all = cleanLines(lines), size = 1000
  canvas.width = canvas.height = size
  let ink = INKS[0], wide = 2, now = null, raf = 0
  const stroke = (l, from = 0) => {
    x.strokeStyle = x.fillStyle = l.c; x.lineWidth = [0, 9, 20, 52][l.w]; x.lineCap = x.lineJoin = 'round'
    if (l.p.length === 2) { x.beginPath(); x.arc(l.p[0], l.p[1], x.lineWidth / 2, 0, 7); return x.fill() }
    x.beginPath(); x.moveTo(l.p[from], l.p[from + 1]); for (let i = from + 2; i < l.p.length; i += 2) x.lineTo(l.p[i], l.p[i + 1]); x.stroke()
  }
  const draw = () => { x.clearRect(0, 0, size, size); all.forEach(l => stroke(l)) }
  const count = () => all.reduce((n, l) => n + l.p.length / 2, 0)
  const spot = e => { const r = canvas.getBoundingClientRect(); return [fine((e.clientX - r.left) / r.width * 1000), fine((e.clientY - r.top) / r.height * 1000)] }
  if (on) {
    canvas.addEventListener('pointerdown', e => { if (now || count() > LIMIT) return; canvas.setPointerCapture?.(e.pointerId); now = { c: ink, w: wide, p: spot(e), id: crypto.randomUUID().slice(0, 8) }; all.push(now); stroke(now); on(now, 0) })
    canvas.addEventListener('pointermove', e => {
      if (!now) return
      const [a, b] = spot(e), n = now.p.length
      if (Math.hypot(a - now.p[n - 2], b - now.p[n - 1]) < 7 || count() > LIMIT) return
      now.p.push(a, b); stroke(now, n - 2); on(now, n)
    })
    for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, () => { if (now) { const l = now; now = null; on(l, l.p.length) } })
  }
  draw()
  return {
    get lines() { return all.map(({ c, w, p }) => ({ c, w, p })) }, get empty() { return !all.length },
    mine: () => all.filter(l => !l.far), // with their names, to send them again
    ink(c) { ink = c }, wide(w) { wide = w },
    undo(id) { const i = id ? all.findIndex(l => l.id === id) : all.findLastIndex(l => !l.far); if (i < 0) return null; const [l] = all.splice(i, 1); draw(); return l.id },
    clear() { all.length = 0; draw() },
    // A piece of a line from the other phone: at says where in the line it goes on.
    far(id, piece, at) {
      let l = all.find(o => o.id === id && o.far)
      if (!l) { if (all.length > 900) return; l = { ...cleanLine({ ...piece, p: [] }), id, far: true }; all.push(l) }
      const more = cleanLine(piece).p; if (at !== l.p.length || !more.length || l.p.length > 2 * LIMIT) return
      const n = l.p.length; l.p.push(...more); stroke(l, Math.max(0, n - 2))
    },
    // Draws the picture again, line by line.
    replay() { cancelAnimationFrame(raf); const total = count(), t0 = performance.now(), ms = Math.min(4200, 700 + total * 5); const go = t => { const upto = Math.min(1, (t - t0) / ms) * total; let n = 0; x.clearRect(0, 0, size, size); for (const l of all) { const len = l.p.length / 2, k = Math.min(len, Math.ceil(upto - n)); if (k <= 0) break; stroke({ ...l, p: l.p.slice(0, k * 2) }); n += len } if (upto < total && canvas.isConnected) raf = requestAnimationFrame(go) }; raf = requestAnimationFrame(go) },
  }
}
