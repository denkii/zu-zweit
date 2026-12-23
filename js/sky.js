// The two skies: each one shows the real hour and weather of its person.
import { html } from './ui.js'
import { hourIn, sky, sunAt } from './day.js'
const cloud = (x, y, k) => html`<g transform="translate(${x} ${y}) scale(${k})"><path d="M8 26a9 9 0 0 1 1-18 13 13 0 0 1 24-2 10 10 0 0 1 5 20z"/></g>`
const spread = (n, make) => Array.from({ length: n }, (_, i) => make((i * 37 + 11) % 100, (i * 53 + 17) % 60, i))

export function half(person, seen, stars, side) {
  const hour = hourIn(person?.zone ?? undefined), s = sunAt(hour, seen), kind = seen?.kind ?? 'clear'
  const wet = kind === 'rain' || kind === 'storm'
  return html`<div class="half ${side} sky-${sky(hour, seen)} is-${kind}">
    <span class="${s.moon ? 'moon' : 'sun'}" style="left:${s.x}%;top:${s.y}%"></span>
    <svg class="air" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      ${kind === 'clear' ? '' : html`<g class="clouds">${cloud(6, 14, 1)}${cloud(50, 30, 1.1)}${cloud(28, 44, .7)}</g>`}
      ${wet ? html`<g class="rain">${spread(16, (x, y) => html`<path d="M${x} ${y + 22}l-2 7"/>`)}</g>` : ''}
      ${kind === 'snow' ? html`<g class="snow">${spread(18, (x, y) => html`<circle cx="${x}" cy="${y + 22}" r="1.100"/>`)}</g>` : ''}
      ${kind === 'fog' ? html`<g class="fog"><path d="M0 48h100M0 58h100M0 68h100"/></g>` : ''}
    </svg>
    ${Array.from({ length: Math.min(stars, 14) }, (_, i) => html`<svg class="star" viewBox="0 0 20 20" aria-hidden="true" style="left:${10 + (i * 29 + 8) % 78}%;top:${8 + (i * 17 + 5) % 44}%"><path d="M10 1l2.200 6.800L19 10l-6.800 2.200L10 19l-2.200-6.800L1 10l6.800-2.200z"/></svg>`)}
    <svg class="hill" viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true"><path d="${side === 'left' ? 'M0 34C50 8 110 14 200 44V60H0z' : 'M0 44C90 14 150 8 200 34V60H0z'}"/></svg>
    <svg class="house" viewBox="0 0 40 40" aria-hidden="true"><path class="wall" d="M4 19 20 5l16 14v21H4z"/><rect class="window" x="15" y="20" width="10" height="10" rx="1.500"/></svg>
  </div>`
}
// The gap between the skies gets smaller as the day comes closer, and is gone on the day itself.
export const gap = days => days === 0 ? 0 : days == null || days < 0 ? 14 : Math.min(28, 3 + Math.round(days / 3))
