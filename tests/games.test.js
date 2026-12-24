import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { GAMES, OWN, WHO, KNOW, TWIN, DRAW, EMOJI, STORY, CARDS, THEMES, themeOf } from '../js/dates.js'
import { deal, four, memory, same, agree, beats, sides, status, plainWord } from '../js/games.js'
import { LOOKS } from '../js/heaven.js'

test('at least ten games, and the database knows the same ones', () => {
  const sql = readFileSync('supabase/migrations/20261223233000_zu_zweit_dates.sql', 'utf8'), stored = Object.keys(GAMES).filter(k => GAMES[k].kind !== 'live')
  assert.ok(stored.length >= 10)
  const list = sql.match(/coalesce\(p_game in \(([^)]+)\)/)[1].match(/\w+/g); assert.deepEqual([...list].sort(), [...stored].sort())
  assert.deepEqual(sql.match(/array array\[([^\]]+)\]/)[1].match(/\w+/g).sort(), [...stored].sort())
  assert.deepEqual(sql.match(/select p_game in \(([^)]+)\)/)[1].match(/\w+/g).sort(), stored.filter(k => GAMES[k].kind === 'turns').sort())
  for (const [k, n] of Object.entries(OWN)) assert.match(sql, new RegExp(`when '${k}' then ${n}\\b`))
})
test('words in both languages, nothing twice, enough for weeks', () => {
  for (const list of [WHO, KNOW, TWIN, DRAW, EMOJI, STORY]) { for (const x of list) assert.ok(x.de && x.en && !/ß/.test(x.de), JSON.stringify(x)); assert.equal(new Set(list.map(x => x.de)).size, list.length) }
  for (const x of KNOW) for (const l of ['de', 'en']) assert.ok(sides(x[l]).every(Boolean) && sides(x[l]).length === 2, x[l])
  assert.deepEqual([WHO.length / 8, KNOW.length / 6, TWIN.length / 5, DRAW.length / 6, EMOJI.length, STORY.length, THEMES.length], [16, 16, 16, 20, 30, 24, 12]); assert.equal(new Set(CARDS).size, CARDS.length)
  for (const T of THEMES) { assert.ok(LOOKS[T.sky]); assert.equal(new Set(T.games).size, 3); for (const g of T.games) assert.ok(GAMES[g], g); for (const l of ['de', 'en']) assert.ok(T[l].name && T[l].ready && T[l].talk) }
  assert.equal(themeOf('2026-12-21'), THEMES[0]); assert.equal(themeOf('2026-12-28'), THEMES[1]); assert.equal(themeOf('2027-03-15'), THEMES[0]); assert.ok(themeOf('2026-12-14'))
})
test('both phones get the same round, and the next one is different', () => {
  for (const g of ['who', 'know', 'twin', 'clock', 'memory', 'stars', 'story', 'emoji']) { assert.deepEqual(deal(g, 3), deal(g, 3, [], false)); assert.notDeepEqual(deal(g, 3), deal(g, 4), g) }
  assert.equal(new Set([...deal('draw', 2, [], true), ...deal('draw', 2, [], false)].map(x => x.de)).size, 6)
  const pass = (g, from) => Array.from({ length: 16 }, (_, i) => deal(g, from + i)).flat().map(x => x.de)
  for (const g of ['who', 'know', 'twin']) { const [one, two, three] = [pass(g, 1), pass(g, 17), pass(g, 33)]; assert.equal(new Set(one).size, one.length, 'sixteen rounds without a repeat'); for (const later of [two, three]) assert.deepEqual([...later].sort(), [...one].sort()); assert.notDeepEqual(two, one); assert.notDeepEqual(three, two) }
  for (const [g, n] of [['who', 16], ['know', 16], ['twin', 16], ['emoji', 30], ['story', 24]]) for (let no = 1; no < n * 4; no++) { const now = new Set(deal(g, no).map(x => x.de)); assert.ok(!deal(g, no + 1).some(x => now.has(x.de)), `${g} ${no}: nothing twice in a row`) }
  const own = deal('who', 1, ['Wer schnarcht?']); assert.equal(own.length, 8); assert.equal(own[0].de, 'Wer schnarcht?'); assert.equal(own[1], WHO[0])
  const deck = deal('memory', 5); assert.equal(deck.length, 16); for (const f of deck) assert.equal(deck.filter(x => x === f).length, 2)
})
test('four in a row: across, up, both slants, full, and no move after the end', () => {
  const run = cols => four(cols.map((c, i) => ({ mine: i % 2 === 0, data: { c } })))
  assert.equal(run([0, 0, 1, 1, 2, 2, 3]).won, true); assert.equal(run([0, 1, 0, 1, 0, 1, 0]).won, true); assert.equal(run([6, 0, 5, 0, 1, 0, 1, 0]).won, false)
  assert.equal(run([0, 1, 1, 2, 2, 3, 2, 3, 3, 6, 3]).won, true); assert.equal(run([6, 5, 5, 4, 4, 3, 4, 3, 3, 0, 3]).won, true)
  const over = run([0, 0, 1, 1, 2, 2, 3, 5]); assert.equal(over.cells[0][5], null); assert.equal(run([0, 1]).over, false)
  assert.equal(run([0, 0, 0, 0, 0, 0, 0]).cells.flat().filter(x => x !== null).length, 6, 'a full column takes nothing'); assert.equal(run([9, -1, 'x']).last, null)
})
test('memory counts pairs once', () => {
  const deck = ['a', 'a', 'b', 'b'], m = (mine, a, b) => ({ mine, data: { a, b } })
  assert.deepEqual(memory(deck, [m(true, 0, 2), m(false, 0, 1), m(true, 0, 1), m(false, 2, 2)]), { found: { 0: false, 1: false }, mine: 0, theirs: 1, over: false })
  assert.equal(memory(deck, [m(true, 0, 1), m(false, 3, 2)]).over, true)
})
test('small rules', () => {
  assert.ok(same(' Die Katze!', 'katze') && same('Käse', 'KASE') && same('🍕', '🍕') && !same('', '') && !same('!', '?') && !same('Hund', 'Katze')); assert.equal(plainWord('Strasse'), plainWord('Straße'))
  assert.ok(agree('me', 'you') && agree('both', 'both') && !agree('me', 'me') && !agree('both', 'me'))
  assert.deepEqual([beats(1, 0), beats(0, 2), beats(2, 1), beats(0, 1), beats(2, 2)], [1, 1, 1, -1, 0])
})
test('whose turn it is', () => {
  const st = (steps, done = false) => ({ steps, done }), s = (step, mine, theirs_in) => ({ step, mine, theirs_in })
  assert.equal(status('who', st([])), 'new'); assert.equal(status('who', st([s(0, null, true)])), 'turn'); assert.equal(status('stars', st([s(0, {}, false)])), 'wait'); assert.equal(status('who', { ...st([]), last: { no: 1, seen: false } }), 'done'); assert.equal(status('who', { ...st([]), last: { no: 1, seen: true } }), 'new')
  assert.equal(status('lie', st([s(0, {}, false)])), 'wait'); assert.equal(status('lie', st([s(0, {}, true)])), 'turn'); assert.equal(status('lie', st([s(0, {}, true), s(1, {}, false)])), 'wait')
  assert.equal(status('four', { moves: [{ mine: true }] }), 'wait'); assert.equal(status('four', { moves: [{ mine: false }] }), 'turn'); assert.equal(status('paint'), 'live')
})
