import test from 'node:test'
import assert from 'node:assert/strict'
import * as api from '../js/api.js'
import * as demo from '../js/demo.js'
import { KINDS, message } from '../supabase/functions/zz-push/texts.ts'
import { readFileSync, readdirSync } from 'node:fs'
import { esc, html } from '../js/ui.js'
import { kindOf, place, hours } from '../js/weather.js'

test('the trial version offers exactly what the server offers', () => assert.deepEqual(Object.keys(demo).sort(), Object.keys(api).sort()))
test('the trial version hides like the database', async () => {
  const h = await demo.home()
  assert.equal(h.day.answer.theirs, null); assert.equal(h.day.answer.theirs_in, true)
  assert.ok((await demo.answer(h.today, 0, 'ich')).answer.theirs)
  await assert.rejects(demo.answer(h.today, 0, 'neu'), { code: 'ZZ001' })
  await assert.rejects(demo.openLetter('l2'), { code: 'ZZ002' })
})
test('every message the database sends has a text in both languages', () => {
  const sql = readdirSync('supabase/migrations').map(f => readFileSync(`supabase/migrations/${f}`, 'utf8')).join('\n')
  const kinds = [...sql.matchAll(/zz\.tell\(([^;]*)\);/g)].flatMap(m => [...m[1].matchAll(/'(\w+)'/g)].map(x => x[1]))
  assert.deepEqual([...new Set(kinds)].sort(), Object.keys(KINDS).sort())
  assert.equal(message('thought', 'de', 'A$&').body, 'A$& denkt gerade an dich.')
  assert.equal(message('thought', 'en', '').body, 'Your love is thinking of you.')
  assert.equal(message('constructor', 'de', 'x'), null)
})
test('what people type is never treated as page code', () => {
  assert.equal(esc(`<img src=x onerror="a('b')">&`), '&lt;img src=x onerror=&quot;a(&#39;b&#39;)&quot;&gt;&amp;')
  assert.equal(String(html`<p>${'<b>'}${html`<i>${1}</i>`}${null}${false}${[html`<u></u>`, '&']}</p>`), '<p>&lt;b&gt;<i>1</i><u></u>&amp;</p>')
})
test('sunrise is read as the local hour of the place', () => assert.deepEqual([hours('2026-12-23T08:12'), hours(undefined)], [8.2, null]))
test('once the app is online, the page may talk to exactly that server', async () => {
  const { SUPABASE_URL } = await import('../js/config.js'), page = readFileSync('index.html', 'utf8')
  assert.equal(page.includes('supabase.co'), Boolean(SUPABASE_URL)); if (SUPABASE_URL) assert.ok(page.includes(`${SUPABASE_URL} `))
})
test('weather codes become a picture, places become rough', () => {
  assert.deepEqual([0, 1, 2, 3, 45, 61, 71, 80, 86, 95, 999].map(kindOf), ['clear', 'clear', 'cloud', 'cloud', 'fog', 'rain', 'snow', 'rain', 'snow', 'storm', 'cloud'])
  assert.deepEqual(place({ name: 'Zürich', latitude: 47.36667, longitude: 8.55, timezone: 'Europe/Zurich', country: 'Schweiz', admin1: 'Zürich' }), { place: 'Zürich', lat: 47.4, lon: 8.6, zone: 'Europe/Zurich', more: 'Zürich, Schweiz' })
})
