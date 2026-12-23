import test from 'node:test'
import assert from 'node:assert/strict'
import { dayIn, daysUntil, clock, ago, sky, sunAt, closeness, together } from '../js/day.js'
import { heart, daysIn, monthPlus } from '../js/stars.js'
import { card } from '../supabase/functions/zz-mail/card.js'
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
test('sky and sun follow the real sunrise and sunset', () => {
  assert.deepEqual([3, 7, 12, 20, 22].map(h => sky(h)), ['night', 'dawn', 'day', 'dusk', 'night'])
  const winter = { rise: 8.2, set: 16.6 }
  assert.deepEqual([7, 9, 12, 16, 19].map(h => sky(h, winter)), ['night', 'dawn', 'day', 'dusk', 'night'])
  assert.ok(sunAt(12, winter).y < sunAt(9, winter).y)
  assert.deepEqual([4, 12, 19, 23.9].map(h => sunAt(h, winter).moon), [true, false, true, true])
  for (let h = 0; h < 24; h += .25) for (const s of [undefined, winter, { rise: 3.1, set: 23.2 }, { rise: 0, set: 0 }]) { const p = sunAt(h, s); assert.ok(p.x >= 10 && p.x <= 90 && p.y >= 10 && p.y <= 62, `${h} ${JSON.stringify([s, p])}`) }
})
test('both languages have the same texts and gaps', () => {
  assert.deepEqual(Object.keys(TEXTS.de).sort(), Object.keys(TEXTS.en).sort())
  const gaps = s => (s.match(/\{\w+\}/g) ?? []).sort().join()
  for (const k of Object.keys(TEXTS.de)) assert.equal(gaps(TEXTS.de[k]), gaps(TEXTS.en[k]), k)
  assert.ok(Object.values(TEXTS.de).every(s => !/ß/.test(s)))
  setLang('de')
  assert.equal(t('w_days', { n: 23 }), '23 Tage zusammen')
  assert.equal(t('w_days', { n: 1 }), '1 Tag zusammen')
})
test('the drops come closer day by day and are one on the day itself', () => {
  assert.deepEqual([closeness(null), closeness(-1), closeness(0)], [0, 0, 1])
  const near = [200, 60, 23, 7, 1].map(closeness); assert.deepEqual(near, [...near].sort((a, b) => a - b)); assert.ok(near[4] < 1)
})
test('days together and the next feast', () => {
  assert.equal(together(null, '2026-12-23'), null)
  assert.deepEqual(together('2026-12-23', '2026-12-23'), { days: 0, next: { count: 100, day: '2027-04-02' } })
  assert.deepEqual(together('2024-12-24', '2026-12-23'), { days: 729, next: { years: 2, day: '2026-12-24' } })
  assert.deepEqual(together('2024-12-23', '2026-12-23').next, { count: 800, day: '2027-03-03' })
  assert.deepEqual(together('2024-02-29', '2026-12-31').next, { years: 3, day: '2027-02-28' })
})
test('every day of a month has its own place on the heart, big enough for a finger', () => {
  for (const m of ['2026-02', '2026-12', '2028-02']) {
    const s = heart(m); assert.equal(s.length, daysIn(m)); assert.equal(s.at(-1).day, `${m}-${daysIn(m)}`)
    for (const [i, a] of s.entries()) { assert.ok(a.x > 3 && a.x < 97 && a.y > 2 && a.y < 98); for (const b of s.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > 6, `${a.day} ${b.day}`) }
  }
  assert.deepEqual([monthPlus('2026-12', 1), monthPlus('2026-01', -1)], ['2027-01', '2025-12'])
})
test('an email never carries page code and always leads to the app', () => {
  const m = card({ text: 'Hi <img src=x>\n"du"', lang: 'en', button: 'x' })
  assert.doesNotMatch(m, /<img/); assert.match(m, /Hi &#60;img src=x&#62;<br>&#34;du&#34;/); assert.match(m, /href="https:\/\/denkii\.github\.io\/zu-zweit\/#\/"/)
})
