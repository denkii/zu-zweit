// One game. Works live, when both are in it, and one after the other. The page asks the server again whenever the other phone says that something happened.
import { t, lang } from '../i18n.js'
import { html, $, toast, icons } from '../ui.js'
import { api } from '../backend.js'
import { GAMES } from '../dates.js'
import { deal, four, memory, same, agree, beats, off, sides, LINES, COLS, ROWS } from '../games.js'
import { pad, INKS } from '../pad.js'
import { catcher } from '../catcher.js'
import { calm, buzz } from '../motion.js'
import { online } from './seen.js'

const HANDS = ['✊', '✋', '✌️']
// Seconds until the next round comes by itself. More where there is something to read.
const REST = { turns: 12, plain: 20, riddle: 25 }, READ = 40
export function game(root, app, id) {
  const G = GAMES[id], here = `dates/${id}`
  let st = null, first = true, cur = 0, busy = false, stage = '', open = [], far = {}, running = null, sheetPad = null, peek = null, guess = null, gone = false, rest = null, back = false
  const live = () => app.peer && app.where === here
  const say = (k, more = {}) => app.live?.send({ g: id, k, ...more })
  const items = () => deal(id, st.no, st.cards ?? [], first)
  const at = i => st.steps?.find(s => s.step === i) ?? { mine: null, theirs_in: false, theirs: null }
  const name = app.name
  const cheer = (big, el = $('.play', root)) => { const r = el?.getBoundingClientRect(); if (big) app.sparks.fireworks(5); else if (r) app.sparks.burst(r.left + r.width / 2, r.top + 90, { count: 30 }); buzz(big ? [30, 50, 60] : 25) }

  root.innerHTML = String(html`<header class="head"><a class="round" href="#/dates" aria-label="${t('a_back')}">${icons.back}</a><h1>${G.name[lang]}</h1></header>
    <p class="with" role="status"></p><section class="card play play-${id}"><p class="hint">${t('loading')}</p></section><p class="hint inset">${G.rule[lang]}</p><p class="before inset"></p>`)
  const box = $('.play', root)
  const put = content => { box.innerHTML = String(content) }

  function who() {
    const el = $('.with', root); if (!el) return
    const doing = live() && far.doing && Date.now() - far.at < 6000
    el.className = `with ${live() ? 'on' : ''}`
    el.innerHTML = String(live() ? html`<i class="dot on"></i>${doing ? t(far.doing, { name }) : t('g_here', { name })}` : online(app) ? html`<i class="dot on"></i>${t('g_online', { name })} <button class="link" data-do="call">${t('g_call')}</button>` : html`<i class="dot"></i>${t(G.kind === 'live' ? 'g_alone' : 'g_later', { name })}`)
  }
  // A finished round stays on the page until somebody goes on. go: that is now.
  async function load(go = false) {
    const all = await api.games(); let next = all.games[id]
    if (gone || st?.done && !go) return
    const l = next.last
    if (l && (!l.seen || !go && l.no === st?.no)) { next = await api.result(id, l.no); if (gone || st?.done && !go) return }
    const fresh = !st || st.no !== next.no
    first = all.first; const before = JSON.stringify(st); st = next
    if (fresh) begin()
    if (fresh || before !== JSON.stringify(st)) { peek = null; news(fresh) }
  }
  function begin() {
    running?.stop(); running = null; cur = 0; open = []; peek = null; guess = null; stage = ''; rest = null; back = false; far.ready = far.mine = false; far.score = null
    if (G.kind === 'plain') cur = Array.from({ length: G.steps }, (_, i) => i).find(i => !at(i).mine) ?? G.steps
  }
  const goOn = () => app.attempt(async () => { await load(true); box.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' }) })
  const lookBack = () => app.attempt(async () => { st = await api.result(id, st.last.no); if (gone) return; begin(); back = true; render() })
  // Counts only while somebody is looking, and stops for whoever wants to stay.
  function restLine() {
    const el = $('.by-itself', box), head = $('.ask-this', box); if (!el) return
    if (el.previousElementSibling !== head) box.prepend(head, el) // on top, where it is seen before the list is read
    rest ??= back ? 0 : id === 'story' ? READ : REST[G.kind]
    el.innerHTML = String(rest > 0 ? html`<span>${t('g_on_in', { n: rest })}</span> <button class="link" data-do="stay">${t('g_stay')}</button>` : back ? '' : t('g_stays'))
  }
  function tick() {
    const el = $('.by-itself span', box); if (!el || document.hidden || !(rest > 0)) return
    if (--rest) el.textContent = t('g_on_in', { n: rest }); else { restLine(); goOn() }
  }
  const reading = () => { if (rest > 0 && rest < 8) { rest = 9; tick() } }
  for (const k of ['touchmove', 'wheel']) root.addEventListener(k, reading, { passive: true })
  // Something changed: never take away what somebody is just typing, drawing or catching.
  function news(fresh) {
    const now = place()
    if (!fresh && now === stage && ['ask', 'make', 'guess'].includes(now.split(' ')[0])) return who()
    render()
  }
  async function send(data, last, step) {
    if (busy) return
    busy = true
    await app.attempt(async () => {
      try { st = await api.play(id, st.no, step, data, last); app.tell() } catch (e) { if (e.code !== 'ZZ001') throw e; await load() }
      if (!gone) render()
    })
    busy = false
  }
  async function again() { await app.attempt(async () => { st = await api.again(id, st.no); app.tell(); begin(); if (!gone) { render(); toast(t('g_new')) } }) }
  const place = () => G.kind === 'live' ? 'live' : G.kind === 'turns' ? `turns ${st.moves.length}` : G.kind === 'riddle' ? (!at(0).mine ? 'make' : !at(0).theirs ? 'wait' : !at(1).mine ? 'guess' : 'end') : cur >= G.steps || G.steps === 1 && at(0).theirs ? 'end' : at(cur).mine ? `show ${cur}` : `ask ${cur}`
  const foot = more => st.done ? html`<div class="row foot"><a class="quiet" href="#/dates">${t('g_done')}</a><button class="main" data-do="on">${t('g_on')}</button></div><p class="by-itself hint"></p>` : html`<div class="row foot"><button class="quiet" data-do="again">${t('g_again')}</button>${more ?? html`<a class="main" href="#/dates">${t('g_done')}</a>`}</div>`

  function render() {
    draw(); restLine()
    const old = G.kind !== 'live' && !st.done && st.last && !(st.moves ?? st.steps).some(x => x.mine)
    $('.before', root).innerHTML = old ? String(html`<button class="link" data-do="before">${t('g_before')}</button>`) : ''
  }
  function draw() {
    stage = place(); who()
    if (G.kind === 'live') return paint()
    if (G.kind === 'turns') return ({ four: showFour, memory: showMemory, story: showStory })[id]()
    if (G.kind === 'riddle') return riddle()
    if (stage === 'end') return end()
    const step = html`<p class="count" aria-label="${t('g_step', { n: cur + 1, of: G.steps })}">${Array.from({ length: G.steps }, (_, i) => html`<i class="${i === cur ? 'now' : at(i).mine ? 'was' : ''}"></i>`)}</p>`
    if (stage.startsWith('ask')) return ask(step)
    const s = at(cur), item = items()[cur]
    put(html`${G.steps > 1 ? step : ''}${title(item)}${s.theirs ? pair(cur) : html`<p class="hint turn">${t('g_wait', { name })}</p><div class="versus">${side(says()[0], mineText(cur))}${side(says()[1], '…')}</div>`}<button class="main big" data-do="next">${t(cur + 1 < G.steps ? 'g_next' : 'g_result')}</button>`)
    if (s.theirs && good(cur) > 0 && far.cheered !== `${st.no} ${cur}`) { far.cheered = `${st.no} ${cur}`; cheer() }
  }

  // ---- games in which both answer the same ----
  const title = item => id === 'who' || id === 'twin' ? html`<h2 class="ask-this">${item[lang]}</h2>` : id === 'know' ? html`<h2 class="ask-this">${sides(item[lang]).join(` ${t('g_or')} `)}?</h2>` : id === 'clock' ? html`<h2 class="ask-this">${t('g_clock', { n: item })}</h2>` : ''
  const side = (label, text, cls = '') => html`<div class="${cls}"><small>${label}</small><b>${text}</b></div>`
  const people = a => a === 'both' ? t('g_both') : a === 'me' ? t('you') : name
  const flip = a => a === 'me' ? 'you' : a === 'you' ? 'me' : a
  const seconds = ms => `${(ms / 1000).toLocaleString(lang === 'de' ? 'de-CH' : 'en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} s`
  function mineText(i) { const m = at(i).mine, item = items()[i]; return id === 'who' ? people(m.a) : id === 'know' ? sides(item[lang])[m.a] : id === 'twin' ? m.text : id === 'rps' ? HANDS[m.a] : id === 'clock' ? seconds(m.ms) : m.n }
  function theirText(i) { const o = at(i).theirs, item = items()[i]; return id === 'who' ? people(flip(o.a)) : id === 'know' ? sides(item[lang])[o.a] : id === 'twin' ? o.text : id === 'rps' ? HANDS[o.a] : id === 'clock' ? seconds(o.ms) : o.n }
  // Points of one step: how often it was a hit, or who was better.
  function good(i) {
    const { mine: m, theirs: o } = at(i)
    if (!m || !o) return 0
    return id === 'who' ? +agree(m.a, o.a) : id === 'know' ? +(m.g === o.a) + +(o.g === m.a) : id === 'twin' ? +same(m.text, o.text) : id === 'rps' ? beats(m.a, o.a) : id === 'clock' ? Math.sign(off(o.ms, items()[i]) - off(m.ms, items()[i])) : Math.sign(m.n - o.n)
  }
  const says = () => id === 'who' ? [t('g_you_say'), t('g_they_say', { name })] : [t('you'), name]
  function pair(i) {
    const p = good(i), { mine: m, theirs: o } = at(i)
    const text = id === 'who' || id === 'twin' ? t(p ? 'g_same' : 'g_other') : id === 'know' ? `${t(m.g === o.a ? 'g_knew' : 'g_knew_not', { name })} ${t(o.g === m.a ? 'g_known' : 'g_known_not', { name })}` : p === 0 ? t('g_draw') : p > 0 ? t('g_you_win') : t('g_they_win', { name })
    return html`<div class="versus ${p > 0 ? 'hit' : ''}">${side(says()[0], mineText(i))}${side(says()[1], theirText(i))}</div><p class="say-it">${text}</p>`
  }
  function ask(step) {
    const item = items()[cur], pick = (list, legend) => html`<fieldset class="picks"><legend>${legend}</legend>${list.map(([v, x]) => html`<button class="soft" data-pick="${v}">${x}</button>`)}</fieldset>`
    guess = null
    if (id === 'who') return put(html`${step}${title(item)}${pick([['me', t('g_me')], ['you', name], ['both', t('g_both')]], '')}`)
    if (id === 'know') return put(html`${step}${title(item)}${pick(sides(item[lang]).map((x, i) => [i, x]), t('g_your_pick'))}`)
    if (id === 'rps') return put(html`${step}<h2 class="ask-this">${t('g_hand')}</h2><div class="hands">${HANDS.map((x, i) => html`<button class="soft" data-pick="${i}" aria-label="${t(`g_hand_${i}`)}">${x}</button>`)}</div>`)
    if (id === 'twin') return put(html`${step}${title(item)}<form data-form="word" novalidate><label>${t('g_word')}<input name="text" maxlength="40" autocomplete="off" enterkeyhint="send"></label><button class="main">${t('g_send')}</button></form>`)
    if (id === 'clock') return put(html`${step}${title(item)}<button class="clock-button" data-do="clock">${t('g_start')}</button><p class="hint">${t('g_clock_hint')}</p>`)
    put(html`<div class="arena"><canvas aria-label="${G.name[lang]}"></canvas><div class="over"><b></b><button class="main" data-do="ready">${t(live() ? 'g_ready' : 'g_start')}</button></div><p class="points"><span>0</span><span class="theirs"></span></p></div>`)
  }
  function end() {
    const all = Array.from({ length: G.steps }, (_, i) => i), done = all.filter(i => at(i).mine && at(i).theirs), sum = f => done.reduce((n, i) => n + f(good(i)), 0), won = sum(p => +(p > 0)), lost = sum(p => +(p < 0))
    const head = done.length < G.steps ? t('g_wait_all', { name }) : id === 'who' || id === 'twin' ? t('g_sum_same', { n: won, of: G.steps }) : id === 'know' ? t('g_sum_know', { n: sum(p => p), of: G.steps * 2 }) : won === lost ? t('g_draw') : t(won > lost ? 'g_you_win' : 'g_they_win', { name })
    put(html`<h2 class="ask-this">${head}</h2>${id === 'stars' && done.length ? html`<p class="hint">${t('g_together', { n: at(0).mine.n + at(0).theirs.n })}</p>` : ''}<ul class="rows result">${all.map(i => html`<li><div>${id === 'rps' || id === 'stars' ? '' : html`<small>${id === 'clock' ? seconds(items()[i] * 1000) : items()[i][lang]}</small>`}<div class="versus slim ${good(i) > 0 ? 'hit' : ''}">${side(says()[0], mineText(i))}${side(says()[1], at(i).theirs ? theirText(i) : '…')}</div></div></li>`)}</ul>${foot()}`)
    if (done.length === G.steps && far.party !== st.no) { far.party = st.no; cheer(won >= lost) }
  }
  function count(go) { // 3, 2, 1 on both phones at about the same moment
    const b = $('.over b', box), btn = $('.over button', box); if (!b || running) return
    running = { stop() { clearTimeout(running?.timer) } }; btn.hidden = true
    const tick = n => { if (gone || !b.isConnected) return; b.textContent = n || ''; if (n) { buzz(15); running.timer = setTimeout(tick, 800, n - 1) } else { $('.over', box).hidden = true; go() } }
    tick(3)
  }
  function catchStars() {
    const step = cur, shown = $('.points span', box), theirs = $('.points .theirs', box); let told = 0
    if (live() && far.score != null) theirs.textContent = `${name}: ${far.score}`
    running = catcher($('canvas', box), items(), { score(n) { shown.textContent = n; buzz(8); if (Date.now() - told > 180) { told = Date.now(); say('score', { n }) } }, done(n) { running = null; say('score', { n }); send({ n }, true, step) } })
  }

  // ---- make one, then guess ----
  function riddle() {
    const topic = id === 'emoji' ? items()[0] : null, m = at(0), g = at(1)
    if (stage === 'make') {
      if (id === 'lie') return put(html`<h2>${t('g_lie_make')}</h2><form data-form="lie" novalidate>${[0, 1, 2].map(i => html`<div class="lie-line"><label>${t('g_line', { n: i + 1 })}<input name="t${i}" maxlength="140" autocomplete="off"></label><label class="choice"><input type="radio" name="lie" value="${i}"><span>${t('g_lie')}</span></label></div>`)}<button class="main">${t('g_send')}</button></form>`)
      if (id === 'emoji') return put(html`<h2 class="ask-this">${topic[lang]}</h2><form data-form="emoji" novalidate><label>${t('g_emojis')}<input name="text" class="emojis" maxlength="60" autocomplete="off"></label><label>${t('g_solution', { name })}<input name="secret" maxlength="80" autocomplete="off"></label><button class="main">${t('g_send')}</button></form>`)
      put(html`<h2>${t('g_draw_pick')}</h2><fieldset class="words"><legend>${t('g_draw_hint', { name })}</legend>${items().map((w, i) => html`<label class="choice"><input type="radio" name="word" value="${i}" ${i ? '' : 'checked'}><span>${w[lang]}</span></label>`)}</fieldset>${easel()}<button class="main big" data-do="drawn">${t('g_send')}</button>`)
      sheetPad = pad($('canvas', box), { on(_, n) { if (!n) say('doing', { d: 'g_draws' }) } }); return
    }
    if (stage === 'wait') return put(html`<h2>${t('g_wait', { name })}</h2><p class="hint">${t('g_wait_riddle', { name })}</p>${made(m.mine, true)}${foot(html`<a class="main" href="#/dates">${t('g_other_game')}</a>`)}`), show()
    if (stage === 'guess') {
      const o = m.theirs
      if (id === 'lie') put(html`<h2>${t('g_which_lie', { name })}</h2><div class="picks tall">${(o.texts ?? []).map((x, i) => html`<button class="soft" data-lie="${i}">${x}</button>`)}</div>`)
      else put(html`${id === 'emoji' ? html`<p class="hint">${topic[lang]}</p>` : ''}${made(o)}<form data-form="guess" novalidate><label>${t('g_what')}<input name="text" maxlength="80" autocomplete="off" enterkeyhint="send"></label><button class="main">${t('g_guess')}</button></form>`)
      return show()
    }
    const o = m.theirs, right = hit(g.mine, o), back = g.theirs ? hit(g.theirs, m.mine) : null
    put(html`<h2 class="ask-this">${t(right ? 'g_right' : 'g_wrong')}</h2>${made(o)}<p class="say-it">${id === 'lie' ? '' : t('g_was', { text: word(o.secret), guess: g.mine.text })}</p>
      <hr><h2>${back === null ? t('g_wait', { name }) : t(back ? 'g_they_right' : 'g_they_wrong', { name })}</h2>${g.theirs && id !== 'lie' ? html`<p class="say-it">${t('g_they_said', { name, guess: g.theirs.text })}</p>` : ''}${made(m.mine)}${foot()}`)
    show(); if (right && far.cheered !== st.no) { far.cheered = st.no; cheer(back) }
  }
  const word = s => s && typeof s === 'object' ? s[lang] : s
  const hit = (g, o) => id === 'lie' ? g.guess === o.secret : id === 'draw' ? same(g.text, o.secret?.de) || same(g.text, o.secret?.en) : same(g.text, o.secret)
  const made = o => id === 'draw' ? html`<canvas class="picture" data-lines="${JSON.stringify(o.lines ?? [])}" aria-label="${t('g_picture')}"></canvas>` : id === 'emoji' ? html`<p class="emojis big-one">${o.text}</p>` : html`<ol class="lies">${(o.texts ?? []).map((x, i) => html`<li class="${o.secret === i ? 'lie' : ''}">${x}${o.secret === i ? html` <small>${t('g_lie')}</small>` : ''}</li>`)}</ol>`
  const show = () => { for (const c of box.querySelectorAll('canvas[data-lines]')) { const p = pad(c, { lines: JSON.parse(c.dataset.lines) }); if (!calm()) p.replay() } }
  const easel = () => html`<div class="easel"><canvas aria-label="${t('g_picture')}"></canvas><div class="inks" role="group" aria-label="${t('g_inks')}">${INKS.map((c, i) => html`<button type="button" data-ink="${c}" aria-label="${t('g_ink', { n: i + 1 })}" aria-pressed="${i === 0}" style="background:${c}"></button>`)}</div><div class="chips">${[1, 2, 3].map(w => html`<button type="button" class="soft wide-${w}" data-wide="${w}" aria-label="${t(`g_wide_${w}`)}" aria-pressed="${w === 2}"><i></i></button>`)}<button type="button" class="soft" data-do="undo">${t('p_undo')}</button><button type="button" class="soft" data-do="clear">${t('g_clear')}</button></div></div>`

  // ---- taking turns ----
  const myTurn = () => !st.done && !st.moves.at(-1)?.mine
  const turnText = () => t(!st.moves.length ? 'g_begin' : myTurn() ? 'g_your_turn' : 'g_their_turn', { name })
  function showFour() {
    const b = four(st.moves), text = b.line ? t(b.won ? 'g_you_win' : 'g_they_win', { name }) : b.over ? t('g_draw') : turnText()
    put(html`<h2 class="ask-this">${text}</h2><div class="four ${myTurn() && !b.over ? 'mine' : ''}">${Array.from({ length: COLS }, (_, c) => html`<button data-col="${c}" ${myTurn() && !b.over && b.cells[ROWS - 1][c] === null ? '' : 'disabled'} aria-label="${t('g_col', { n: c + 1 })}: ${b.cells.map(r => r[c]).filter(x => x !== null).map(x => x ? t('you') : name).join(', ')}">${Array.from({ length: ROWS }, (_, i) => { const r = ROWS - 1 - i, v = b.cells[r][c]; return html`<i class="${v === null ? '' : v ? 'me' : 'them'} ${b.last?.[0] === r && b.last[1] === c ? 'last' : ''} ${b.line?.some(([a, d]) => a === r && d === c) ? 'win' : ''}">${v === null ? '' : v ? '♥' : '★'}</i>` })}</button>`)}</div><p class="legend"><span><i class="me">♥</i>${t('you')}</span><span><i class="them">★</i>${name}</span></p>${b.over || st.done ? foot() : ''}`)
    if (b.over && far.party !== st.no) { far.party = st.no; cheer(b.won) }
  }
  function showMemory() {
    const deck = items(), m = memory(deck, st.moves), lastMove = st.moves.at(-1), missed = lastMove && m.found[lastMove.data.a] === undefined ? [lastMove.data.a, lastMove.data.b] : []
    const up = i => m.found[i] !== undefined || open.includes(i) || peek === i || (!open.length && missed.includes(i))
    put(html`<h2 class="ask-this">${m.over ? t('g_all_pairs') : turnText()}</h2><div class="memory">${deck.map((f, i) => html`<button data-card="${i}" class="${up(i) ? 'up' : ''} ${m.found[i] !== undefined ? m.found[i] ? 'me' : 'them' : ''}" ${myTurn() && !m.over && m.found[i] === undefined && !open.includes(i) && open.length < 2 ? '' : 'disabled'} aria-label="${t('g_card', { n: i + 1 })}${up(i) ? `: ${f}` : ''}"><span>${up(i) ? f : ''}</span></button>`)}</div><p class="legend"><span><i class="me"></i>${t('you')} ${m.mine}</span><span><i class="them"></i>${name} ${m.theirs}</span></p>${m.over ? foot() : ''}`)
    if (m.over && far.party !== st.no) { far.party = st.no; cheer(true) }
  }
  function showStory() {
    const start = items()[0][lang], over = st.moves.length >= LINES, draft = $('[name=line]', box)?.value ?? ''
    put(html`<div class="story hand"><p class="start">${start}</p>${st.moves.map(m => html`<p class="${m.mine ? 'me' : 'them'}">${m.data.text}</p>`)}</div>
      ${over ? html`<h2 class="ask-this">${t('g_story_end')}</h2>${foot()}` : myTurn() ? html`<form data-form="story" novalidate><label>${turnText()} ${t('g_lines_left', { n: LINES - st.moves.length })}<textarea name="line" rows="3" maxlength="240">${draft}</textarea></label><button class="main">${t('g_send')}</button></form>` : html`<p class="hint turn">${turnText()}</p>`}`)
    if (over && far.party !== st.no) { far.party = st.no; cheer(true) }
  }

  // ---- one canvas for two: only live, nothing is stored ----
  let queue = new Map(), flush = 0
  function paint() {
    if (sheetPad) return
    put(html`${easel()}<div class="row foot"><button class="soft" data-do="keep">${t('g_keep')}</button><a class="main" href="#/dates">${t('g_done')}</a></div>`)
    sheetPad = pad($('canvas', box), { on(line, n) { if (n < line.p.length && !queue.has(line)) queue.set(line, n); flush ||= setTimeout(push, 60) } })
    say('hello')
  }
  const piece = (l, from, to) => say('line', { i: l.id, at: from, l: { c: l.c, w: l.w, p: l.p.slice(from, to) } })
  function push() { flush = 0; for (const [l, n] of queue) piece(l, n, l.p.length); queue.clear() }

  // What the other phone sends while both are here. Only lights and lines; everything that counts goes through the server.
  function hear(p) {
    if (p?.g !== id || !st && G.kind !== 'live') return
    if (p.k === 'doing' && ['g_thinks', 'g_writes', 'g_draws'].includes(p.d)) { far.doing = p.d; far.at = Date.now(); who() }
    if (p.k === 'next' && G.kind === 'plain' && p.n === cur + 1 && at(cur).mine && at(cur).theirs) { cur++; render() }
    if (p.k === 'ready' && id === 'stars' && stage.startsWith('ask')) { far.ready = true; if (far.mine) { say('go'); count(catchStars) } else { const b = $('.over b', box); if (b && !running) b.textContent = t('g_is_ready', { name }) } }
    if (p.k === 'go' && id === 'stars' && far.mine) count(catchStars)
    if (p.k === 'score' && Number.isInteger(p.n)) { far.score = Math.min(999, Math.max(0, p.n)); const e = $('.points .theirs', box); if (e) e.textContent = `${name}: ${far.score}` }
    if (p.k === 'peek' && id === 'memory' && !st.done && Number.isInteger(p.n) && !open.length && (!myTurn() || !st.moves.length)) { peek = p.n; render() }
    if (p.k === 'col' && id === 'four' && !st.done && !myTurn()) for (const b of box.querySelectorAll('[data-col]')) b.classList.toggle('over-it', Number(b.dataset.col) === p.n)
    if (id === 'paint' && sheetPad) {
      if (p.k === 'line' && typeof p.i === 'string' && p.i.length < 20 && Number.isInteger(p.at)) sheetPad.far(p.i, p.l, p.at)
      if (p.k === 'undo' && typeof p.i === 'string') sheetPad.undo(p.i)
      if (p.k === 'clear') { sheetPad.clear(); toast(t('g_cleared', { name })) }
      if (p.k === 'hello') mineAgain()
    }
  }
  let own = []
  const mineAgain = () => { own.forEach((l, i) => setTimeout(() => { if (!gone) for (let n = 0; n < l.p.length; n += 400) piece(l, n, n + 400) }, i * 25)) }

  const doing = d => { if (Date.now() - (far.told ?? 0) > 2500) { far.told = Date.now(); say('doing', { d }) } }
  box.addEventListener('input', () => doing('g_writes'))
  box.addEventListener('pointerover', e => { const c = e.target.closest?.('[data-col]'); if (c && myTurn()) say('col', { n: Number(c.dataset.col) }) })
  box.addEventListener('submit', e => {
    e.preventDefault()
    const f = e.target, kind = f.dataset.form, need = [...f.querySelectorAll('input:not([type=radio]), textarea')].find(x => !x.value.trim())
    if (need) return need.focus()
    if (kind === 'word') send({ text: f.text.value.trim() }, cur === G.steps - 1, cur)
    if (kind === 'lie') { if (!f.lie.value) return toast(t('g_mark_lie')); send({ texts: [0, 1, 2].map(i => f[`t${i}`].value.trim()), secret: Number(f.lie.value) }, false, 0) }
    if (kind === 'emoji') { if (/[\p{L}\p{N}]/u.test(f.text.value)) return toast(t('g_only_emojis')); send({ text: f.text.value.trim(), secret: f.secret.value.trim() }, false, 0) }
    if (kind === 'guess') send({ text: f.text.value.trim() }, true, 1)
    if (kind === 'story') send({ text: f.line.value.trim() }, st.moves.length + 1 >= LINES, st.moves.length)
  })
  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return
    const { pick, lie, col, card, ink, wide } = b.dataset, what = b.dataset.do
    if (pick !== undefined && stage.startsWith('ask')) {
      const last = cur === G.steps - 1
      if (id === 'who') send({ a: pick }, last, cur)
      if (id === 'rps') send({ a: Number(pick) }, last, cur)
      if (id === 'know') { if (guess === null) { guess = Number(pick); $('.picks', box).outerHTML = String(html`<fieldset class="picks"><legend>${t('g_guess_pick', { name })}</legend>${sides(items()[cur][lang]).map((x, i) => html`<button class="soft" data-pick="${i}">${x}</button>`)}</fieldset>`); $('.picks button', box).focus({ preventScroll: true }) } else send({ a: guess, g: Number(pick) }, last, cur) }
      doing('g_thinks')
    }
    if (lie !== undefined) send({ guess: Number(lie) }, true, 1)
    if (col !== undefined) { const move = { mine: true, data: { c: Number(col) } }; send(move.data, four([...st.moves, move]).over, st.moves.length) }
    if (card !== undefined && open.length < 2) {
      open.push(Number(card)); say('peek', { n: Number(card) }); render(); box.querySelector(`[data-card="${card}"]`)?.focus({ preventScroll: true })
      if (open.length === 2) { const [a, c] = open, move = { mine: true, data: { a, b: c } }, n = st.moves.length; setTimeout(() => { if (gone) return; send(move.data, memory(items(), [...st.moves, move]).over, n).then(() => { open = []; peek = null; if (!gone) render() }) }, calm() ? 300 : 750) }
    }
    if (ink) { sheetPad.ink(ink); for (const x of box.querySelectorAll('[data-ink]')) x.setAttribute('aria-pressed', x === b) }
    if (wide) { sheetPad.wide(Number(wide)); for (const x of box.querySelectorAll('[data-wide]')) x.setAttribute('aria-pressed', x === b) }
    if (what === 'undo') { const gone = sheetPad.undo(); if (gone && id === 'paint') { own = own.filter(l => l.id !== gone); say('undo', { i: gone }) } }
    if (what === 'clear') { sheetPad.clear(); own = []; if (id === 'paint') say('clear') }
    if (what === 'next') { cur++; say('next', { n: cur }); render() }
    if (what === 'again') again()
    if (what === 'on') goOn()
    if (what === 'before') lookBack()
    if (what === 'stay') { rest = 0; restLine(); $('[data-do=on]', box)?.focus({ preventScroll: true }) }
    if (what === 'call') { say('call'); toast(t('g_called', { name })) }
    if (what === 'drawn') { if (sheetPad.empty) return toast(t('g_draw_first')); const w = items()[Number($('[name=word]:checked', box).value)]; send({ lines: sheetPad.lines, secret: { de: w.de, en: w.en } }, false, 0) }
    if (what === 'keep') $('canvas', box).toBlob(blob => { const a = document.createElement('a'), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 1000; x.fillStyle = '#fbfbff'; x.fillRect(0, 0, 1000, 1000); x.drawImage($('canvas', box), 0, 0); a.href = c.toDataURL('image/png'); a.download = 'zu-zweit.png'; a.click() })
    if (what === 'ready') { if (!live()) return count(catchStars); far.mine = true; b.disabled = true; $('.over b', box).textContent = t('g_wait_ready', { name }); say('ready'); if (far.ready) { say('go'); count(catchStars) } }
    if (what === 'clock') { const step = cur; if (!running) { running = { from: performance.now(), stop() {} }; b.classList.add('runs'); b.textContent = t('g_stop'); doing('g_thinks') } else { const ms = Math.round(performance.now() - running.from); running = null; send({ ms }, step === G.steps - 1, step) } }
  })
  const pointer = () => { if (id === 'paint' && sheetPad) own = sheetPad.mine() }
  box.addEventListener('pointerup', () => setTimeout(pointer))

  if (G.kind === 'live') { stage = 'live'; render() } else app.attempt(load)
  const beat = setInterval(who, 3000), second = setInterval(tick, 1000)
  return {
    leave() { gone = true; clearInterval(beat); clearInterval(second); running?.stop() },
    news() { if (G.kind !== 'live') load().catch(() => {}) }, there: () => { if (!live()) { far.ready = false; const b = $('.over button', box); if (b?.disabled && far.mine && !running) { far.mine = false; b.disabled = false; b.textContent = t('g_start'); $('.over b', box).textContent = '' } } else if (id === 'paint') say('hello'); who() }, hear, update: who,
  }
}
