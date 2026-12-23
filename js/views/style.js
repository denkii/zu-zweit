// "App gestalten": every change shows at once in the sky above and is saved by itself.
import { t, lang } from '../i18n.js'
import { html, $, ask, toast, icons } from '../ui.js'
import { LOOKS } from '../heaven.js'
import { OPTIONS, ACCENTS, CARDS, PRESETS, PLAIN, clean } from '../looks.js'
import { settle, glide, buzz } from '../motion.js'
import { sealOf } from './letters.js'
import { dropsIn, drop } from './today.js'

const TABS = ['ready', 'sky', 'color', 'type', 'start', 'letters', 'more']
let tab = 'ready'
const fade = k => k === 'real' ? 'linear-gradient(100deg, #ff8f68, #84397f 46%, #1a2163 54%, #060a28)' : `linear-gradient(${LOOKS[k].sky.join()})`

export function style(root, app) {
  const set = (more, quiet) => { app.wear({ ...app.look, ...more }, true); if (!quiet) sample() }
  const radio = (key, face) => { const all = Object.entries(OPTIONS[key]).map(([k, x]) => html`<label class="${face === 'pills' ? 'choice' : face === 'tiles' ? 'tile' : 'dot'} ${key}-${k}"><input type="radio" name="${key}" value="${k}" ${app.look[key] === k ? 'checked' : ''}>${face === 'tiles' ? html`<i style="background:${fade(k)}"></i>` : face === 'dots' ? html`<i style="background:${x.hex}"></i>` : ''}<span>${x[lang]}</span></label>`); return html`<fieldset class="${face}"><legend>${t(`y_${key}`)}</legend>${face === 'tiles' ? html`<div class="strip">${all}</div>` : all}</fieldset>` }
  const onOff = (key, note) => html`<label class="switch"><span>${t(`y_${key}`)}${note ? html`<small>${t(note)}</small>` : ''}</span><input type="checkbox" role="switch" name="${key}" ${app.look[key] ? 'checked' : ''}><i></i></label>`
  const own = () => !Object.values(ACCENTS).some(a => a.hex === app.look.accent)
  const parts = {
    ready: () => html`<div class="tiles"><div class="strip">${Object.entries(PRESETS).map(([k, p]) => html`<button class="tile" data-ready="${k}"><i style="background:${fade(p.style.sky)}"><b style="background:${p.style.accent}"></b><b style="background:${OPTIONS.lamp[p.style.lamp].hex}"></b></i><span>${p[lang]}</span></button>`)}</div></div><p class="hint">${t('y_ready')}</p>
      <button class="soft" data-do="dice">${t('y_dice')}</button>`,
    sky: () => html`${radio('sky', 'tiles')}${app.look.sky === 'real' ? onOff('weather') : ''}${onOff('glow', 'y_glow_note')}`,
    color: () => html`<fieldset class="dots"><legend>${t('y_accent')}</legend>${Object.entries(ACCENTS).map(([k, x]) => html`<label class="dot"><input type="radio" name="accent" value="${x.hex}" ${app.look.accent === x.hex ? 'checked' : ''}><i style="background:${x.hex}"></i><span>${x[lang]}</span></label>`)}
      <label class="dot free ${own() ? 'on' : ''}"><input type="color" name="free" value="${app.look.accent}"><i ${own() ? html`style="background:${app.look.accent}"` : ''}></i><span>${t('y_free')}</span></label></fieldset>${radio('lamp', 'dots')}${radio('spark', 'pills')}`,
    type: () => html`${radio('glass', 'pills')}${radio('font', 'pills')}${radio('size', 'pills')}`,
    start: () => html`<label>${t('y_call')}<input name="call" maxlength="30" value="${app.look.call}" placeholder="${app.home.partner?.name || t('partner')}" autocomplete="off"></label><label>${t('y_think')}<input name="think" maxlength="24" value="${app.look.think}" placeholder="${t('think')}" autocomplete="off"></label>
      ${radio('count', 'pills')}<fieldset class="order"><legend>${t('y_cards')}</legend><ul class="rows">${[...app.look.cards, ...Object.keys(CARDS).filter(c => !app.look.cards.includes(c))].map(c => { const i = app.look.cards.indexOf(c), name = CARDS[c][lang]; return html`<li><label class="switch"><span>${name}</span><input type="checkbox" role="switch" name="card" value="${c}" ${i >= 0 ? 'checked' : ''}><i></i></label><button class="round small" type="button" data-up="${c}" aria-label="${t('y_up', { name })}" ${i > 0 ? '' : 'disabled'}>${icons.up}</button></li>` })}</ul></fieldset>`,
    letters: () => html`<div class="sample"></div>${radio('wax', 'dots')}${radio('sign', 'pills')}<p class="hint">${t('y_seal_note', { name: app.name })}</p>${radio('hand', 'pills')}${radio('paper', 'dots')}`,
    more: () => html`${onOff('calm', 'y_calm_note')}${onOff('buzz')}${radio('clock', 'pills')}${radio('temp', 'pills')}<button class="soft" data-do="reset">${t('y_reset')}</button>`,
  }
  const sample = () => { const el = $('.sample', root); if (el) el.innerHTML = String(html`<div class="envelope" aria-hidden="true"><span class="flap"></span><span class="wax-spot">${sealOf(app.look, app.home.me.name)}</span><strong>${t('y_sample')}</strong></div>`) }
  const panel = () => { const x = $('.strip', root)?.scrollLeft; $('.panel', root).innerHTML = String(parts[tab]()); if (x) $('.strip', root)?.scrollTo(x, 0); sample() }
  const names = () => { const h = app.home; $('.hero', root).innerHTML = String(html`${drop(app, h.me, t('you'), app.seen[0], true, true)}${drop(app, h.partner, app.name, app.seen[1], false, true)}`) }
  const tabs = jump => { for (const b of root.querySelectorAll('[role=tab]')) { b.setAttribute('aria-selected', b.dataset.tab === tab); b.tabIndex = b.dataset.tab === tab ? 0 : -1 } glide($('.tabs .lens', root), $('[aria-selected=true]', root), jump) }
  root.innerHTML = String(html`<div class="hero" aria-hidden="true"></div><header class="head"><a class="round" href="#/us" aria-label="${t('a_back')}">${icons.back}</a><h1>${t('y_title')}</h1></header>
    <div class="work"><div class="tabs" role="tablist"><span class="lens"></span>${TABS.map(k => html`<button role="tab" id="t-${k}" aria-controls="panel" data-tab="${k}">${t(`y_tab_${k}`)}</button>`)}</div><section class="card panel" id="panel" role="tabpanel"></section><p class="hint inset">${t('y_note')}</p></div>`)
  names(); panel(); tabs(true); settle([$('.work', root)])
  const leave = app.sky.follow(p => { dropsIn($('.hero', root), p) })
  const scrolled = () => { if (!root.isConnected) return; const y = Math.max(0, scrollY); app.sky.set({ lift: y, dim: Math.min(1, y / (innerHeight * .5)) * .34 }) }
  addEventListener('scroll', scrolled, { passive: true }); scrolled()

  const go = k => { $('.strip', root)?.scrollTo(0, 0); tab = k; tabs(); panel(); $(`[data-tab=${k}]`, root).scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }) }
  $('.tabs', root).addEventListener('keydown', e => { const i = TABS.indexOf(tab) + (e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0); if (TABS[i] && TABS[i] !== tab) { e.preventDefault(); go(TABS[i]); $(`[data-tab=${tab}]`, root).focus() } })
  const whole = (next, text) => { const before = app.look; app.wear(clean(next), true); names(); panel(); tabs(true); document.fonts?.ready.then(() => { if (root.isConnected) { tabs(true); dispatchEvent(new Event('resize')) } }); toast(text, { text: t('p_undo'), run: () => { app.wear(before, true); if (root.isConnected) { names(); panel() } } }) }
  root.addEventListener('change', ev => {
    const { name, value, checked } = ev.target
    if (name === 'free') { set({ accent: value }); return panel() }
    if (name === 'card') { set({ cards: checked ? [...app.look.cards, value] : app.look.cards.filter(c => c !== value) }); panel(); return $(`[name=card][value=${value}]`, root).focus() }
    if (name === 'call' || name === 'think') return set({ [name]: value }), names()
    set({ [name]: ev.target.type === 'checkbox' ? checked : value })
    if (name === 'accent') { $('.free', root).classList.remove('on') }
    if (name === 'sky') { panel(); $(`[name=sky][value=${value}]`, root).focus({ preventScroll: true }) }
    if (['clock', 'temp', 'glow'].includes(name)) names()
    if (name === 'font' || name === 'size') { const fit = () => { if (root.isConnected) { tabs(true); dispatchEvent(new Event('resize')) } }; fit(); document.fonts?.ready.then(fit) } // the lenses sit on words that have a new width now
    if (name === 'spark') { const r = ev.target.closest('label').getBoundingClientRect(); app.sparks.burst(r.left + r.width / 2, r.top + r.height / 2, { count: 26 }) }
    if (name === 'buzz' && checked) buzz([30, 50, 60])
  })
  root.addEventListener('input', ev => { if (ev.target.name === 'free') set({ accent: ev.target.value }); if (ev.target.name === 'call' || ev.target.name === 'think') { set({ [ev.target.name]: ev.target.value }); names() } })
  root.addEventListener('click', ev => app.attempt(async () => {
    const b = ev.target.closest('button'), pick = o => { const k = Object.keys(o); return k[Math.random() * k.length | 0] }
    if (!b) return
    if (b.dataset.tab) go(b.dataset.tab)
    if (b.dataset.ready) { const p = PRESETS[b.dataset.ready], r = b.getBoundingClientRect(); whole({ ...app.look, ...p.style }, t('y_worn', { name: p[lang] })); app.sparks.burst(r.left + r.width / 2, r.top + r.height / 3, { count: 30 }) }
    if (b.dataset.up) { const c = [...app.look.cards], i = c.indexOf(b.dataset.up); [c[i - 1], c[i]] = [c[i], c[i - 1]]; set({ cards: c }); panel(); ($(`[data-up=${b.dataset.up}]:not(:disabled)`, root) ?? $(`[name=card][value=${b.dataset.up}]`, root)).focus() }
    if (b.dataset.do === 'dice') { const x = {}; for (const k of ['sky', 'lamp', 'font', 'spark', 'hand', 'paper', 'wax', 'sign']) x[k] = pick(OPTIONS[k]); whole({ ...app.look, ...x, accent: ACCENTS[pick(ACCENTS)].hex }, t('y_diced')) }
    if (b.dataset.do === 'reset' && await ask(t('y_reset_sure'), t('y_reset'))) whole(PLAIN, t('y_was_reset'))
  }))
  return {
    leave: () => { leave(); removeEventListener('scroll', scrolled); app.keep() },
    update: () => { names(); if (!app.typing()) panel() },
    tick: names,
  }
}
