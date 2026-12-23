import { t, lang } from '../i18n.js'
import { html, $, icons } from '../ui.js'
import { longDay } from '../day.js'
import { heart, monthPlus } from '../stars.js'
import { questionBlock, photoBlock, showPhotos, listen } from '../entry.js'
import { settle, gsap, calm } from '../motion.js'
import { api } from '../backend.js'

const monthName = m => new Intl.DateTimeFormat(lang === 'de' ? 'de-CH' : 'en-GB', { timeZone: 'UTC', month: 'long', year: 'numeric' }).format(new Date(`${m}-15T12:00:00Z`))
export function diary(root, app) {
  let list = null, more = false, lit = new Map(), month = app.home.today.slice(0, 7), first = month
  root.innerHTML = String(html`<header class="head"><h1>${t('sky_title')}</h1><p>${t('sky_text')}</p></header><section class="stars"></section><section class="list"></section>`)
  const map = $('.stars', root), box = $('.list', root)
  const day = e => html`<article class="card day" id="d-${e.day}"><h2>${longDay(e.day, lang)}</h2>
    ${e.q !== null ? questionBlock(e, app.name) : ''}${e.photo.mine || e.photo.theirs_in ? photoBlock(e, app.name) : ''}</article>`
  const show = () => {
    box.innerHTML = String(html`${!list ? html`<p class="hint">${t('loading')}</p>` : !list.length ? html`<p class="card">${t('diary_none')}</p>` : html`<h2 class="over">${t('sky_list')}</h2>${list.map(day)}`}
      ${more ? html`<button class="soft" data-do="more">${t('diary_more')}</button>` : ''}`)
    showPhotos(box)
  }
  // One month of stars. The line follows the days you were both here; a full month closes the heart.
  const draw = dir => {
    const spots = heart(month), full = spots.filter(s => lit.get(s.day) === 2), some = spots.filter(s => lit.has(s.day))
    const line = spots.map((s, i) => i && lit.get(s.day) === 2 && lit.get(spots[i - 1].day) === 2 ? html`<path d="M${spots[i - 1].x.toFixed(1)} ${spots[i - 1].y.toFixed(1)}L${s.x.toFixed(1)} ${s.y.toFixed(1)}"/>` : '')
    map.innerHTML = String(html`<div class="chart"><svg viewBox="0 0 100 100" aria-hidden="true">${line}${spots.filter(s => !lit.has(s.day) && s.day <= app.home.today).map(s => html`<circle class="dust" cx="${s.x.toFixed(1)}" cy="${s.y.toFixed(1)}" r=".45"/>`)}</svg>
      ${some.map(s => html`<button class="day-star ${full.includes(s) ? 'full' : ''} ${s.day === app.home.today ? 'now' : ''}" data-star="${s.day}" style="left:${s.x.toFixed(1)}%;top:${s.y.toFixed(1)}%" aria-label="${t(full.includes(s) ? 'star_full' : 'star_half', { date: longDay(s.day, lang) })}"></button>`)}
      ${full.length ? html`<p class="sum"><span class="n">${full.length}</span></p>` : ''}</div>
      <div class="months"><button class="round" data-do="prev" aria-label="${t('sky_prev')}" ${month <= first ? 'disabled' : ''}>${icons.back}</button><h2 aria-live="polite">${monthName(month)}</h2><button class="round" data-do="next" aria-label="${t('sky_next')}" ${month >= app.home.today.slice(0, 7) ? 'disabled' : ''}>${icons.next}</button></div>`)
    if (!gsap || calm()) return
    gsap.from(map.querySelectorAll('.day-star'), { scale: 0, opacity: 0, duration: .7, stagger: .022, ease: 'back.out(2.2)', clearProps: 'transform,opacity' })
    for (const [i, p] of [...map.querySelectorAll('path')].entries()) { const l = p.getTotalLength(); gsap.fromTo(p, { strokeDasharray: l, strokeDashoffset: l }, { strokeDashoffset: 0, duration: .3, delay: .25 + i * .022, clearProps: 'all' }) }
    if (dir) gsap.from($('.months h2', map), { x: dir * 26, opacity: 0, duration: .4 })
  }
  const load = async before => { const got = await api.days(before); list = before ? [...list, ...got] : got; more = got.length === 20; if (root.isConnected) show() }
  const loadStars = async quiet => { const s = await api.stars(); lit = new Map(s.map(x => [x.day, x.level])); first = s[0]?.day.slice(0, 7) ?? first; if (root.isConnected && !quiet) draw() }
  // The day of a star: scroll to it, or load older days until it is there.
  async function visit(d) {
    for (let i = 0; i < 60 && list && !list.some(e => e.day === d) && more; i++) await load(list.at(-1).day)
    const el = document.getElementById(`d-${d}`)
    if (!el) return
    el.scrollIntoView({ behavior: calm() ? 'instant' : 'smooth', block: 'start' })
    el.classList.remove('lit'); void el.offsetWidth; el.classList.add('lit')
  }
  listen(root, { attempt: app.attempt, find: d => list.find(e => e.day === d), changed: e => { list = list.map(x => x.day === e.day ? e : x); if (root.isConnected) show(); if (e.answer.theirs || e.photo.theirs) loadStars().catch(() => {}) }, news: app.tell })
  root.addEventListener('click', ev => app.attempt(async () => {
    const what = ev.target.closest('[data-do]')?.dataset.do, star = ev.target.closest('[data-star]')
    if (what === 'more') await load(list.at(-1).day)
    if (what === 'prev') { month = monthPlus(month, -1); draw(-1) }
    if (what === 'next') { month = monthPlus(month, 1); draw(1) }
    if (star) { const r = star.getBoundingClientRect(); app.sparks.burst(r.left + r.width / 2, r.top + r.height / 2, { count: 16, speed: 110, gravity: 20 }); await visit(star.dataset.star) }
  }))
  draw(); show(); app.attempt(async () => { await Promise.all([loadStars(), load(null)]); settle([...box.querySelectorAll('.day')].slice(0, 3)) })
  return {}
}
