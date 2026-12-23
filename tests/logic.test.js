import test from 'node:test'
import assert from 'node:assert/strict'
import { dayIn, daysUntil, clock, ago, sky, sunAt } from '../js/day.js'
import { QUESTIONS, questionFor } from '../js/questions.js'
import { TEXTS, t, setLang } from '../js/i18n.js'

test('the shared day follows the shared zone, not the phone', () => {
  assert.equal(dayIn('Europe/Zurich', new Date('2026-12-23T22:30:00Z')), '2026-12-23')
  assert.equal(dayIn('Europe/Zurich', new Date('2026-12-23T23:30:00Z')), '2026-12-24')
})
test('countdown counts calendar days, also across the clock change', () => {
  assert.equal(daysUntil('2027-01-15', '2026-12-23'), 23)
  assert.equal(daysUntil('2027-03-29', '2027-03-27'), 2)
  assert.equal(daysUntil('2026-12-23', '2026-12-23'), 0)
  assert.equal(daysUntil('2026-12-20', '2026-12-23'), -3)
  assert.equal(daysUntil(null, '2026-12-23'), null)
})
test('no question comes twice within a round', () => {
  assert.ok(QUESTIONS.length >= 120, String(QUESTIONS.length))
  const seen = new Set()
  for (let i = 0; i < QUESTIONS.length; i++) seen.add(questionFor(new Date(Date.UTC(2026, 11, 23 + i)).toISOString().slice(0, 10)))
  assert.equal(seen.size, QUESTIONS.length)
  for (const l of ['de', 'en']) assert.equal(new Set(QUESTIONS.map(q => q[l])).size, QUESTIONS.length)
  assert.ok(QUESTIONS.every(q => /[?.]$/.test(q.de) && /[?.]$/.test(q.en) && !/ß/.test(q.de)))
})
test('clock shows the time of the place', () => {
  const at = new Date('2026-12-23T17:05:00Z')
  assert.equal(clock('Europe/Zurich', at), '18:05')
  assert.equal(clock('America/New_York', at), '12:05')
  assert.equal(clock('Not/AZone', at), '')
})
test('ago is short and in the right language', () => {
  const now = new Date('2026-12-23T12:00:00Z')
  assert.equal(ago('2026-12-23T11:59:40Z', 'de', now), 'gerade eben')
  assert.equal(ago('2026-12-23T11:55:00Z', 'de', now), 'vor 5 Minuten')
  assert.equal(ago('2026-12-23T09:00:00Z', 'en', now), '3 hours ago')
  assert.equal(ago('2026-12-23T12:00:20Z', 'en', now), 'just now')
})
test('sky and sun follow the hour', () => {
  assert.deepEqual([3, 7, 12, 18, 22].map(sky), ['night', 'dawn', 'day', 'dusk', 'night'])
  assert.ok(sunAt(12).y < sunAt(7).y)
  assert.equal(sunAt(23).moon, true)
})
test('both languages have the same texts and gaps', () => {
  assert.deepEqual(Object.keys(TEXTS.de).sort(), Object.keys(TEXTS.en).sort())
  const gaps = s => (s.match(/\{\w+\}/g) ?? []).sort().join()
  for (const k of Object.keys(TEXTS.de)) assert.equal(gaps(TEXTS.de[k]), gaps(TEXTS.en[k]), k)
  assert.ok(Object.values(TEXTS.de).every(s => !/ß/.test(s)))
  setLang('de')
  assert.equal(t('days', { n: 23 }), 'Noch 23 Tage')
  assert.equal(t('days', { n: 1 }), 'Noch 1 Tag')
})
