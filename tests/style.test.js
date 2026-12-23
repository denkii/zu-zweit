import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, no, A, B, X } from './db-helper.js'
import { MOODS, GROUPS, moodOf, oneFace } from '../js/moods.js'
import { OPTIONS, ACCENTS, CARDS, PRESETS, PLAIN, clean, slim, inkOn, asText, contrast } from '../js/looks.js'
import { LOOKS } from '../js/heaven.js'

test('the database takes every mood of the app, and no other', async () => {
  const { call } = await fresh()
  for (const k of Object.keys(MOODS)) await call(A, 'zz_save_me', { mood: k })
  assert.equal(Object.keys(MOODS).length, 32)
  await no(call(A, 'zz_save_me', { mood: 'evil' }), '23514')
})
test('an own mood needs a face and a word; a note leaves with its mood', async () => {
  const { call } = await fresh(), seen = async () => { const { mood, mood_face, mood_note } = (await call(B, 'zz_home')).partner; return [mood, mood_face, mood_note] }
  await call(A, 'zz_save_me', { mood: 'own', face: ' 🐙 ', note: ' achtarmig ' }); assert.deepEqual(await seen(), ['own', '🐙', 'achtarmig'])
  await call(A, 'zz_save_me', { name: 'Ana' }); assert.deepEqual(await seen(), ['own', '🐙', 'achtarmig'])
  await no(call(A, 'zz_save_me', { mood: 'own', face: '🐙', note: '  ' }), '23514'); await no(call(A, 'zz_save_me', { mood: 'own', note: 'x' }), '23514')
  await no(call(A, 'zz_save_me', { mood: 'happy', note: 'x'.repeat(61) }), '23514')
  await call(A, 'zz_save_me', { mood: 'nervous', face: '🐙', note: 'Prüfung um drei' }); assert.deepEqual(await seen(), ['nervous', null, 'Prüfung um drei'])
  await call(A, 'zz_save_me', { mood: 'happy' }); assert.deepEqual(await seen(), ['happy', null, null])
  await call(A, 'zz_save_me', { mood: null, note: 'x' }); assert.deepEqual(await seen(), [null, null, null])
})
test('my look is mine; the other one only gets the seal', async () => {
  const { call } = await fresh()
  await call(A, 'zz_save_me', { style: { sky: 'aurora', call: 'Bärli', wax: 'gold', sign: 'moon' } })
  assert.equal((await call(A, 'zz_home')).me.style.sky, 'aurora')
  const p = (await call(B, 'zz_home')).partner
  assert.deepEqual(p.seal, { wax: 'gold', sign: 'moon' }); assert.doesNotMatch(JSON.stringify(p), /aurora|Bärli|"style"/)
  await no(call(A, 'zz_save_me', { style: ['x'] }), '23514'); await no(call(A, 'zz_save_me', { style: { call: 'x'.repeat(2100) } }), '23514')
  await no(call(X, 'zz_save_me', { style: {} }), '42501')
  await call(A, 'zz_save_me', { mood: 'calm' }); assert.equal((await call(A, 'zz_home')).me.style.sky, 'aurora')
})
test('whatever is stored, the look stays usable', () => {
  for (const bad of [null, 'x', [], { sky: 'constructor', accent: 'red;}', cards: 'photo', size: 9, calm: 'yes', call: {} }]) assert.deepEqual(clean(bad), PLAIN)
  assert.deepEqual(clean({ cards: ['photo', 'photo', 'toString', 'question'] }).cards, ['photo', 'question']); assert.deepEqual(clean({ cards: [] }).cards, [])
  assert.deepEqual(slim(PLAIN), {}); assert.deepEqual(slim({ ...PLAIN, sky: 'ocean', call: ' Schatz ' }), { sky: 'ocean', call: 'Schatz' })
  for (const [k, p] of Object.entries(PRESETS)) assert.deepEqual({ ...PLAIN, ...p.style }, clean(p.style), k)
  for (const k of Object.keys(OPTIONS.sky)) assert.ok(k === 'real' || LOOKS[k], k)
})
test('every colour somebody picks stays readable', () => {
  const all = [...Object.values(ACCENTS).map(a => a.hex)]
  for (const r of [0, 64, 128, 192, 255]) for (const g of [0, 64, 128, 192, 255]) for (const b of [0, 64, 128, 192, 255]) all.push(`#${[r, g, b].map(v => v.toString(16).padStart(2, '0')).join('')}`)
  for (const c of all) { assert.ok(contrast(inkOn(c), c) >= 4.5, c); assert.ok(contrast(asText(c), '#2b2f5e') >= 6, c) }
  for (const a of Object.values(ACCENTS)) assert.equal(inkOn(a.hex), '#ffffff')
})
test('words in both languages for everything', () => {
  const all = [...Object.values(GROUPS), ...Object.values(MOODS), ...Object.values(OPTIONS).flatMap(Object.values), ...Object.values(ACCENTS), ...Object.values(CARDS), ...Object.values(PRESETS)]
  for (const x of all) assert.ok(x.de && x.en && !/ß/.test(x.de), JSON.stringify(x))
  assert.equal(moodOf({ mood: null }, 'de'), null); assert.equal(moodOf({ mood: 'gone' }, 'de'), null)
  assert.deepEqual(moodOf({ mood: 'own', mood_face: '🐙', mood_note: 'so' }, 'en').text, 'so')
  assert.deepEqual([oneFace(' 👨‍👩‍👧 Familie'), oneFace('hallo'), oneFace('  ')], ['👨‍👩‍👧', 'h', ''])
})
