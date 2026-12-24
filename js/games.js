// The rules of the games, without any page. Both phones and the trial version count with the same code.
import { GAMES, OWN, WHO, KNOW, TWIN, DRAW, EMOJI, STORY, CARDS } from './dates.js'

// Chance that comes out the same on both phones.
export function chance(game, no) {
  let a = no * 7919; for (const c of game) a = Math.imul(a ^ c.charCodeAt(0), 2654435761)
  return () => { a = a + 0x6D2B79F5 | 0; let x = Math.imul(a ^ a >>> 15, 1 | a); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296 }
}
export function mix(list, rnd) { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
// The first time through a list keeps its order. After that it is shuffled anew each time, and what was just played comes last.
function part(list, no, n, game) {
  const at = (no - 1) * n, before = Math.floor((at + n - 1) / list.length); let order = list, all = list
  for (let i = 1; i <= before; i++) { const just = order.slice(-n), next = mix(list, chance(`${game} again`, i)); order = [...next.filter(x => !just.includes(x)), ...next.filter(x => just.includes(x))]; all = [...all, ...order] }
  return all.slice(at, at + n)
}
const mine = (cards, list) => [...cards.map(text => ({ de: text, en: text, own: true })), ...list].slice(0, list.length)

// What one round is about. first: which of the two, so that both get different words to draw.
export function deal(game, no, cards = [], first = true) {
  const rnd = chance(game, no)
  if (game === 'who') return mine(cards, part(WHO, no, OWN.who, game))
  if (game === 'know') return mine(cards, part(KNOW, no, OWN.know, game))
  if (game === 'twin') return mine(cards, part(TWIN, no, OWN.twin, game))
  if (game === 'story') return mine(cards, part(STORY, no, 1, game))
  if (game === 'draw') return part(DRAW, no, 6, game).filter((_, i) => i % 2 === (first ? 0 : 1))
  if (game === 'emoji') return part(EMOJI, no, 1, game)
  if (game === 'clock') return mix([4, 5, 6, 7, 8, 9, 10, 11, 12], rnd).slice(0, 3)
  if (game === 'memory') { const faces = mix(CARDS, rnd).slice(0, 8); return mix([...faces, ...faces], rnd) }
  if (game === 'stars') return Array.from({ length: 46 }, (_, i) => ({ at: i * .5 + rnd() * .4, x: .07 + rnd() * .86, speed: .3 + rnd() * .22 + i * .003, gold: i % 9 === 6 }))
  return []
}
// The two sides of "A / B".
export const sides = text => { const [a, ...b] = text.split('/'); return [a.trim(), b.join('/').trim()] }

export const plainWord = s => String(s ?? '').toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/^\s*(der|die|das|ein|eine|einen|the|a|an)\s+/, '').replace(/[^\p{L}\p{N}\p{Extended_Pictographic}]/gu, '')
export const same = (a, b) => plainWord(a) !== '' && plainWord(a) === plainWord(b)
// "me" of the one is "you" of the other.
export const agree = (a, b) => a === 'both' || b === 'both' ? a === b : a !== b
// Rock 0, paper 1, scissors 2. 1: a wins, -1: b wins, 0: the same.
export const beats = (a, b) => [0, 1, -1][(a - b + 3) % 3]
export const off = (ms, target) => Math.abs(ms - target * 1000)

export const COLS = 7, ROWS = 6
// cells[row][col] is true (mine), false (theirs) or null; row 0 is at the bottom.
export function four(moves) {
  const cells = Array.from({ length: ROWS }, () => Array(COLS).fill(null))
  let line = null, last = null
  for (const m of moves) {
    const c = m.data?.c, r = cells.findIndex(row => row[c] === null)
    if (!Number.isInteger(c) || c < 0 || c >= COLS || r < 0 || line) continue
    cells[r][c] = m.mine; last = [r, c]
    for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
      const run = [[r, c]]
      for (const s of [1, -1]) for (let i = 1; cells[r + dr * i * s]?.[c + dc * i * s] === m.mine; i++) run.push([r + dr * i * s, c + dc * i * s])
      if (run.length >= 4) line = run
    }
  }
  return { cells, line, last, won: line ? cells[line[0][0]][line[0][1]] : null, over: Boolean(line) || cells[ROWS - 1].every(x => x !== null) }
}
export function memory(deck, moves) {
  const found = {}
  for (const { mine, data } of moves) if (data && data.a !== data.b && deck[data.a] && deck[data.a] === deck[data.b] && found[data.a] === undefined) found[data.a] = found[data.b] = mine
  const pairs = who => Object.values(found).filter(x => x === who).length / 2
  return { found, mine: pairs(true), theirs: pairs(false), over: Object.keys(found).length === deck.length }
}
export const LINES = 8

// done: a result I have not seen yet. new: nobody has begun. turn: something waits for me. wait: the other one is next. live: only together.
export function status(game, st) {
  const G = GAMES[game]
  if (G.kind === 'live') return 'live'
  if (st.done || st.last && !st.last.seen) return 'done'
  if (G.kind === 'turns') return !st.moves.length ? 'new' : st.moves.at(-1).mine ? 'wait' : 'turn'
  const at = i => st.steps.find(s => s.step === i)
  if (!st.steps.length) return 'new'
  if (G.kind === 'riddle') return !at(0)?.mine ? 'turn' : at(0).theirs_in && !at(1)?.mine ? 'turn' : 'wait'
  return Array.from({ length: G.steps }, (_, i) => at(i)).some(s => !s?.mine) ? 'turn' : 'wait'
}
