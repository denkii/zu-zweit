// The dates in the trial version: the same rules as the database, and an invented partner who plays along.
import { GAMES, OWN } from './dates.js'
import { deal, four, memory, LINES, COLS, ROWS } from './games.js'
import { INKS } from './pad.js'
const copy = structuredClone, fail = code => { throw Object.assign(new Error(code), { code }) }, any = list => list[Math.random() * list.length | 0]
const circle = (cx, cy, r, n = 26) => Array.from({ length: n + 1 }, (_, i) => [cx + Math.cos(i / n * 6.283) * r, cy + Math.sin(i / n * 6.283) * r]).flat().map(Math.round)
const heart = (cx, cy, s) => Array.from({ length: 31 }, (_, i) => { const a = i / 30 * 6.283; return [cx + 16 * Math.sin(a) ** 3 * s, cy - (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * s] }).flat().map(Math.round)
const SNOWMAN = [{ c: INKS[0], w: 2, p: circle(500, 700, 190) }, { c: INKS[0], w: 2, p: circle(500, 400, 125) }, { c: INKS[0], w: 3, p: [455, 375] }, { c: INKS[0], w: 3, p: [545, 375] }, { c: INKS[2], w: 3, p: [500, 410, 590, 430] }, { c: INKS[0], w: 2, p: [400, 280, 600, 280, 570, 280, 570, 170, 430, 170, 430, 280] }]
const SAID = ['Dann ging das Licht aus, und jemand kicherte.', 'Zum Glück hatte einer von uns noch eine Mandarine dabei.', 'Der Pinguin nickte, als hätte er darauf gewartet.', 'Und seitdem reden wir nur noch flüsternd darüber.']

export function gameTable({ monday, alone, me = 'Alex' }) {
  const S = {}, last = {}, cards = []; let poke = () => {}, tell = () => {}
  const open = (game, no) => { const r = S[game] = { no, done: false, cards: [], plays: [] }; for (const c of cards.filter(c => c.game === game && !c.no).slice(0, OWN[game])) { c.no = no; r.cards.push(c.text) } return r }
  for (const [k, G] of Object.entries(GAMES)) if (G.kind !== 'live') open(k, 1)
  const put = (game, step, mine, data) => S[game].plays.push({ step, mine, data: copy(data) })
  const theirs = (game, step) => S[game].plays.find(p => p.step === step && !p.mine), mineAt = (game, step) => S[game].plays.find(p => p.step === step && p.mine)
  if (!alone) { put('who', 0, false, { a: 'both' }); put('lie', 0, false, { texts: ['Ich habe einmal einen Marathon gewonnen.', 'Ich kann mit den Ohren wackeln.', 'Ich habe Angst vor Tauben.'], secret: 0 }); put('four', 0, false, { c: 3 }); put('draw', 0, false, { lines: SNOWMAN, secret: { de: 'Schneemann', en: 'Snowman' } }); put('emoji', 0, false, { text: '🦁👑🌅', secret: 'König der Löwen' }); put('memory', 0, false, { a: 2, b: 9 }) }
  // Like the database: a finished round makes room for the next one, and its result waits until I have seen it.
  const finish = (game, seen) => { S[game].done = true; last[game] = { no: S[game].no, seen, result: state(game) } }
  const now = game => { if (S[game].done) { open(game, S[game].no + 1); if (GAMES[game].kind === 'riddle') join0(game) } return S[game] }
  const state = game => {
    const r = S[game], G = GAMES[game], l = last[game], base = { no: r.no, done: r.done, cards: r.cards, last: l && l.no < r.no ? { no: l.no, seen: l.seen } : null }
    if (G.kind === 'turns') return copy({ ...base, moves: [...r.plays].sort((a, b) => a.step - b.step).map(({ mine, data }) => ({ mine, data })), steps: null })
    const steps = [...new Set(r.plays.map(p => p.step))].sort((a, b) => a - b).map(step => {
      const m = mineAt(game, step), o = theirs(game, step), { secret, ...rest } = o?.data ?? {}
      return { step, mine: m?.data ?? null, theirs_in: Boolean(o), theirs: !m || !o ? null : mineAt(game, step + 1) ? o.data : rest }
    })
    return copy({ ...base, moves: null, steps })
  }
  const answer = (game, step) => {
    const it = deal(game, S[game].no, S[game].cards)[step]
    return { who: () => ({ a: any(['me', 'you', 'both']) }), know: () => ({ a: any([0, 1]), g: any([0, 1]) }), twin: () => ({ text: Math.random() < .5 ? mineAt(game, step).data.text : 'Mandarine' }), rps: () => ({ a: any([0, 1, 2]) }), clock: () => ({ ms: Math.round(it * 1000 + (Math.random() - .5) * 2600) }), stars: () => ({ n: score || 24 }),
      lie: () => ({ guess: any([0, 1, 2]) }), emoji: () => ({ text: Math.random() < .5 ? mineAt(game, 0).data.secret : 'Titanic' }), draw: () => ({ text: Math.random() < .6 ? mineAt(game, 0).data.secret.de : 'Kartoffel' }) }[game]()
  }
  function turn(game) {
    const moves = state(game).moves
    if (game === 'four') { const b = four(moves), free = Array.from({ length: COLS }, (_, c) => c).filter(c => b.cells[ROWS - 1][c] === null); return b.over ? null : { data: { c: any(free) }, over: d => four([...moves, { mine: false, data: d }]).over } }
    if (game === 'memory') { const deck = deal(game, S[game].no), m = memory(deck, moves), left = deck.map((_, i) => i).filter(i => m.found[i] === undefined); if (m.over) return null; const a = any(left), b = Math.random() < .5 ? left.find(i => i !== a && deck[i] === deck[a]) : any(left.filter(i => i !== a)); return { data: { a, b }, over: d => memory(deck, [...moves, { mine: false, data: d }]).over } }
    return moves.length >= LINES ? null : { data: { text: SAID[moves.length >> 1] ?? SAID[0] }, over: () => moves.length + 1 >= LINES }
  }
  let score = 0, timer = 0
  const wait = ms => new Promise(r => setTimeout(r, ms))
  function join(game, step) {
    if (alone) return
    const no = S[game].no
    setTimeout(() => {
      if (S[game].no !== no) return
      if (GAMES[game].kind === 'turns') { const x = S[game].done ? null : turn(game); if (!x) return; put(game, S[game].plays.length, false, x.data); if (x.over(x.data)) finish(game, false) } else {
        if (theirs(game, step)) return
        put(game, step, false, answer(game, step)); if (step === GAMES[game].steps - 1) finish(game, false) }
      poke()
    }, 1100)
  }
  return {
    connect(news, game) { poke = news; tell = game; return () => { poke = tell = () => {}; clearInterval(timer) } },
    // What the invented partner does with a light or a line.
    hear(p) {
      if (alone) return
      const back = (k, more, ms) => setTimeout(() => tell({ g: p.g, k, ...more }), ms)
      if (p.g === 'stars' && p.k === 'ready') { score = 0; back('ready', {}, 700) }
      if (p.g === 'stars' && p.k === 'go') { clearInterval(timer); let n = 0; timer = setInterval(() => { if (++n > 26) return clearInterval(timer); if (n > 3 && Math.random() < .8) score++; tell({ g: 'stars', k: 'score', n: score }) }, 1000) }
      if (p.g === 'paint' && p.k === 'hello') { const l = { c: INKS[1], w: 2, p: heart(700, 330, 11) }; for (let i = 0; i < l.p.length; i += 4) back('line', { i: 'demo-heart', at: i, l: { ...l, p: l.p.slice(i, i + 4) } }, 900 + i * 28) }
    },
    async games() { await wait(60); return { week: monday(), first: true, games: Object.fromEntries(Object.keys(S).map(k => [k, (now(k), state(k))])), cards: copy(cards.filter(c => !c.no)).map(({ no, ...c }) => c).reverse() } },
    async play(game, no, step, data, over) {
      await wait(120); const r = now(game), turns = GAMES[game].kind === 'turns'
      if (r.no !== no || r.done || (turns ? step !== r.plays.length || r.plays.at(-1)?.mine : mineAt(game, step))) fail('ZZ001')
      put(game, step, true, data); if (over && (turns || theirs(game, step))) finish(game, true)
      join(game, step); return state(game)
    },
    async result(game, no) { await wait(120); if (last[game]?.no !== no) fail('ZZ001'); last[game].seen = true; return copy(last[game].result) },
    async again(game, no) { await wait(120); if (now(game).no === no) { open(game, no + 1); if (GAMES[game].kind === 'riddle') join0(game) } return state(game) },
    async cardAdd(game, text) { await wait(120); const r = now(game), dealt = !r.plays.length && r.cards.length < OWN[game]; cards.push({ id: crypto.randomUUID(), game, text: text.trim(), no: dealt ? r.no : null }); if (dealt) r.cards.push(text.trim()); return dealt },
    async cardDelete(id) { const i = cards.findIndex(c => c.id === id && !c.no); if (i >= 0) cards.splice(i, 1) },
  }
  function join0(game) { if (alone) return; put(game, 0, false, game === 'lie' ? { texts: ['Ich war noch nie am Meer.', 'Ich spreche im Schlaf.', 'Ich mag keine Oliven.'], secret: 0 } : game === 'emoji' ? { text: '🚢🧊💔', secret: 'Titanic' } : { lines: [{ c: INKS[1], w: 3, p: heart(500, 480, 22) }], secret: { de: 'Herz', en: 'Heart' } }) }
}
