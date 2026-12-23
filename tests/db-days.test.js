import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, no, A, B, X } from './db-helper.js'

test('an outsider and a visitor get nothing', async () => {
  const { db, as, call, today } = await fresh()
  for (const [fn, ...args] of [['zz_home'], ['zz_days', null], ['zz_letters'], ['zz_nudge'], ['zz_answer', today, 1, 'hi'], ['zz_meet', today], ['zz_save_me', '{}'], ['zz_push_key']]) await no(call(X, fn, ...args), '42501')
  await no(as(null, 'select public.zz_home()', [], 'anon'), '42501')
  for (const table of ['members', 'answers', 'photos', 'letters', 'config', 'devices', 'nudges', 'days']) for (const uid of [A, X]) await no(as(uid, `select * from zz.${table}`), '42501')
  for (const sql of [`select public.zz_push_job('x', '${A}')`, `select public.zz_push_vapid('x', '{}')`, `select public.zz_push_gone('x', 'y')`]) await no(as(A, sql), '42501')
  await no(db.query(`insert into zz.members (user_id, seat) values ('${X}', 3)`), '23514')
})

test('the answer of the other shows only after your own', async () => {
  const { call, today } = await fresh()
  await call(A, 'zz_answer', today, 7, 'Geheimnis')
  const b = await call(B, 'zz_home')
  assert.equal(b.day.answer.theirs_in, true)
  assert.ok(!JSON.stringify([b, await call(B, 'zz_days', null)]).includes('Geheimnis'))
  assert.equal(b.day.q, 7)
  const e = await call(B, 'zz_answer', today, 9, 'Offen')
  assert.deepEqual([e.q, e.answer.mine, e.answer.theirs], [7, 'Offen', 'Geheimnis'])
  assert.equal((await call(A, 'zz_home')).day.answer.theirs, 'Offen')
})

test('an answer can change until both are in, then it is fixed', async () => {
  const { call, today } = await fresh()
  await call(A, 'zz_answer', today, 7, 'eins')
  assert.equal((await call(A, 'zz_answer', today, 7, 'zwei')).answer.mine, 'zwei')
  await call(B, 'zz_answer', today, 7, 'ja')
  await no(call(A, 'zz_answer', today, 7, 'drei'), 'ZZ001')
  await no(call(B, 'zz_answer', today, 7, 'nein'), 'ZZ001')
})

test('older days can be answered late, coming days and empty texts not', async () => {
  const { call, today, before } = await fresh()
  await call(A, 'zz_answer', before(3), 4, 'alt')
  assert.equal((await call(B, 'zz_answer', before(3), 4, 'auch')).answer.theirs, 'alt')
  await no(call(A, 'zz_answer', before(-1), 4, 'x'), '22023')
  await no(call(A, 'zz_answer', today, 4, '   '), '22023')
  await no(call(A, 'zz_answer', today, 4, 'x'.repeat(2001)), '22023')
  const days = await call(A, 'zz_days', null)
  assert.deepEqual(days.map(d => d.day), [before(3)])
  assert.deepEqual(await call(A, 'zz_days', before(3)), [])
})

test('photos: the file itself stays hidden until both are in', async () => {
  const { as, call, today, file, seen } = await fresh()
  await file(A, `${A}/1.jpg`)
  await no(file(B, `${A}/2.jpg`), '42501')
  await no(file(X, `${X}/1.jpg`), '42501')
  await no(call(A, 'zz_photo', today, `${B}/1.jpg`, ''), '22023')
  await no(call(A, 'zz_photo', today, `${A}/missing.jpg`, ''), '22023')
  await call(A, 'zz_photo', today, `${A}/1.jpg`, 'See')
  const h = await call(B, 'zz_home')
  assert.equal(h.day.photo.theirs_in, true); assert.equal(h.day.photo.theirs, null)
  assert.deepEqual([await seen(A), await seen(B), await seen(X)], [[`${A}/1.jpg`], [], []])
  await file(B, `${B}/1.jpg`)
  const e = await call(B, 'zz_photo', today, `${B}/1.jpg`, '')
  assert.deepEqual(e.photo.theirs, { path: `${A}/1.jpg`, note: 'See' })
  assert.deepEqual([await seen(A), await seen(B), await seen(X)], [[`${A}/1.jpg`, `${B}/1.jpg`], [`${A}/1.jpg`, `${B}/1.jpg`], []])
  await file(A, `${A}/3.jpg`)
  await no(call(A, 'zz_photo', today, `${A}/3.jpg`, ''), 'ZZ001')
  assert.deepEqual(await seen(B), [`${A}/1.jpg`, `${B}/1.jpg`])
  await as(A, `delete from storage.objects`)
  assert.deepEqual(await seen(A), [`${A}/1.jpg`, `${B}/1.jpg`], 'only unused own files can go')
})
