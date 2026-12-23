// The days of a month stand on the outline of a heart, evenly spaced. One star always stands on the tip, so no two get in each other's way there.
const N = 720, outline = Array.from({ length: N + 1 }, (_, i) => { const t = i / N * 2 * Math.PI; return [16 * Math.sin(t) ** 3, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))] })
const way = outline.reduce((a, p, i) => [...a, i ? a[i - 1] + Math.hypot(p[0] - outline[i - 1][0], p[1] - outline[i - 1][1]) : 0], [])
export const daysIn = month => new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 0)).getUTCDate()
export function heart(month) {
  const n = daysIn(month)
  return Array.from({ length: n }, (_, i) => { const goal = (n % 2 ? .035 + i / (n - 1) * .93 : i / n) * way[N], k = way.findIndex(w => w >= goal), [x, y] = outline[k]; return { day: `${month}-${String(i + 1).padStart(2, '0')}`, x: 50 + x * 2.65, y: 47 + y * 2.65 } })
}
export const monthPlus = (month, n) => { const d = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)) - 1 + n, 1)); return d.toISOString().slice(0, 7) }
