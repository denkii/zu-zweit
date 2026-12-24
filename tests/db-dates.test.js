import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, no, A, B, X } from './db-helper.js'

const setup = async () => {
  const f = await fresh()
  await f.db.exec(`update zz.config set push_url = 'https://x', push_key = 'k', push_secret = 's'; insert into zz.devices values ('https://web.push.apple.com/a', '${A}', repeat('a', 88), repeat('b', 22)), ('https://web.push.apple.com/b', '${B}', repeat('a', 88), repeat('b', 22))`)
  const play = (who, game, n, step, data, last = false) => f.call(who, 'zz_play', game, n, step, JSON.stringify(data), last)
  const game = async (who, g) => (await f.call(who, 'zz_games')).games[g]
  const sent = async () => (await f.db.query('select body ->> \'kind\' as k from net.sent')).rows.map(r => r.k)
  return { ...f, play, game, sent }
}
test('what the other one played stays hidden until both are in', async () => {
  const { play, game } = await setup()
  await play(A, 'who', 1, 0, { a: 'me' })
  assert.deepEqual((await game(B, 'who')).steps, [{ step: 0, mine: null, theirs_in: true, theirs: null }])
  assert.deepEqual((await play(B, 'who', 1, 0, { a: 'both' })).steps[0], { step: 0, mine: { a: 'both' }, theirs_in: true, theirs: { a: 'me' } })
  await no(play(A, 'who', 1, 0, { a: 'you' }), 'ZZ001')
})
test('the solution comes only after guessing', async () => {
  const { play, game } = await setup()
  await play(A, 'lie', 1, 0, { texts: ['a', 'b', 'c'], secret: 2 }); await play(B, 'lie', 1, 0, { texts: ['d', 'e', 'f'], secret: 1 })
  assert.deepEqual((await game(B, 'lie')).steps[0].theirs, { texts: ['a', 'b', 'c'] })
  const after = await play(B, 'lie', 1, 1, { guess: 0 }, true)
  assert.equal(after.steps[0].theirs.secret, 2); assert.equal(after.done, false)
  assert.equal((await game(A, 'lie')).steps[1].theirs, null, 'their guess waits for mine')
  assert.equal((await play(A, 'lie', 1, 1, { guess: 1 }, true)).done, true)
})
test('taking turns: one after the other, nobody twice, nothing after the end', async () => {
  const { call, play } = await setup()
  await play(B, 'four', 1, 0, { c: 3 })
  await no(play(B, 'four', 1, 1, { c: 3 }), 'ZZ001'); await no(play(A, 'four', 1, 0, { c: 3 }), 'ZZ001'); await no(play(A, 'four', 1, 5, { c: 3 }), 'ZZ001')
  await play(A, 'four', 1, 1, { c: 2 }, true)
  assert.deepEqual((await call(A, 'zz_result', 'four', 1)).moves, [{ mine: false, data: { c: 3 } }, { mine: true, data: { c: 2 } }])
  await no(play(B, 'four', 1, 2, { c: 1 }), 'ZZ001')
})
test('a finished game opens the next round by itself, and the result waits for the other one', async () => {
  const { db, call, play, game } = await setup()
  await no(call(A, 'zz_result', 'stars', 1), 'ZZ001')
  await play(A, 'stars', 1, 0, { n: 7 }, true); await no(call(A, 'zz_result', 'stars', 1), 'ZZ001'); assert.equal((await game(A, 'stars')).no, 1, 'one alone does not finish it')
  const end = await play(B, 'stars', 1, 0, { n: 9 }, true); assert.deepEqual([end.no, end.done, end.last], [1, true, null])
  assert.deepEqual([(await game(B, 'stars')).no, (await game(B, 'stars')).last, (await game(A, 'stars')).last], [2, { no: 1, seen: true }, { no: 1, seen: false }])
  await play(B, 'stars', 2, 0, { n: 3 }, true); assert.deepEqual((await game(A, 'stars')).last, { no: 1, seen: false }, 'still there when the other one is already further')
  const late = await call(A, 'zz_result', 'stars', 1); assert.deepEqual(late.steps[0], { step: 0, mine: { n: 7 }, theirs_in: true, theirs: { n: 9 } })
  await call(A, 'zz_result', 'stars', 1); assert.equal((await game(A, 'stars')).last.seen, true); assert.equal((await db.query(`select cardinality(seen) as n from zz.rounds where game = 'stars' and no = 1`)).rows[0].n, 2)
  await no(call(A, 'zz_result', 'stars', 2), 'ZZ001'); for (const who of [X, null]) await no(call(who, 'zz_result', 'stars', 1), '42501')
})
test('the finished riddle shows everything, and own cards come with the next round by themselves', async () => {
  const { call, play, game } = await setup()
  for (const [w, s] of [[A, 0], [B, 1]]) await play(w, 'lie', 1, 0, { texts: ['a', 'b', 'c'], secret: s })
  await play(A, 'lie', 1, 1, { guess: 1 }, true); await play(B, 'lie', 1, 1, { guess: 1 }, true)
  assert.deepEqual((await call(A, 'zz_result', 'lie', 1)).steps.map(s => s.theirs), [{ texts: ['a', 'b', 'c'], secret: 1 }, { guess: 1 }])
  await play(A, 'story', 1, 0, { text: 'x' }); assert.equal(await call(A, 'zz_card_add', 'story', 'Es war einmal.'), false); await play(B, 'story', 1, 1, { text: 'y' }, true)
  assert.deepEqual([(await game(A, 'story')).no, (await game(A, 'story')).cards], [2, ['Es war einmal.']])
})
test('another round: two taps open one, not two', async () => {
  const { call, play } = await setup()
  await play(A, 'four', 1, 0, { c: 3 })
  assert.equal((await call(A, 'zz_again', 'four', 1)).no, 2); assert.equal((await call(B, 'zz_again', 'four', 1)).no, 2)
  await no(play(B, 'four', 1, 1, { c: 1 }), 'ZZ001')
})
test('a new week brings new rounds, but never in the middle of a game', async () => {
  const { db, call, play, game } = await setup()
  await game(A, 'who'); await play(A, 'four', 1, 0, { c: 3 }); await play(A, 'story', 1, 0, { text: 'x' }, true)
  await play(A, 'rps', 1, 0, { a: 1 }); await db.exec(`update zz.rounds set week = week - 7; update zz.plays set at = now() - interval '9 days' where game = 'rps'`)
  const now = (await call(B, 'zz_games')).games
  assert.deepEqual([now.who.no, now.four.no, now.story.no, now.rps.no], [2, 1, 2, 2])
})
test('own cards: at once when nobody has begun, otherwise in the next round, and none gets lost', async () => {
  const { db, call, play, game } = await setup()
  assert.equal(await call(A, 'zz_card_add', 'who', ' Wer schnarcht? '), true)
  assert.deepEqual((await game(B, 'who')).cards, ['Wer schnarcht?'])
  await db.exec('update zz.rounds set week = week - 7'); assert.deepEqual([(await game(B, 'who')).no, (await game(B, 'who')).cards], [2, ['Wer schnarcht?']], 'nobody played it, so it comes again')
  await play(B, 'who', 2, 0, { a: 'me' })
  assert.equal(await call(A, 'zz_card_add', 'who', 'Wer kocht?'), false)
  const [mine] = (await call(A, 'zz_games')).cards; assert.equal(mine.text, 'Wer kocht?'); assert.deepEqual((await call(B, 'zz_games')).cards, [], 'a surprise until it is dealt')
  await call(B, 'zz_card_delete', mine.id); assert.equal((await call(A, 'zz_games')).cards.length, 1, 'only the own ones')
  assert.deepEqual((await call(A, 'zz_again', 'who', 2)).cards, ['Wer kocht?'])
  await no(call(A, 'zz_card_add', 'four', 'x'), '23514'); await no(call(A, 'zz_card_add', 'who', '  '), '23514'); await no(call(A, 'zz_card_add', 'nope', 'x'), '22023')
})
test('a time for the date, and few messages', async () => {
  const { call, play, sent } = await setup(), at = new Date(Date.now() + 864e5).toISOString()
  await call(A, 'zz_date', at, ' Pizza '); const d = (await call(B, 'zz_home')).date
  assert.equal(new Date(d.at).toISOString(), at); assert.equal(d.text, 'Pizza')
  for (let i = 0; i < 4; i++) await play(A, 'who', 1, i, { a: 'me' })
  assert.deepEqual(await sent(), ['date', 'play'], 'one message for a whole evening of playing')
  await no(call(A, 'zz_date', new Date(Date.now() - 864e5).toISOString(), null), '22023')
  await call(B, 'zz_date', null, 'x'); assert.equal((await call(A, 'zz_home')).date, null)
})
test('nobody else gets in, and nothing odd is stored', async () => {
  const { call, play, as } = await setup()
  for (const who of [X, null]) { await no(call(who, 'zz_games'), '42501'); await no(play(who, 'who', 1, 0, {}), '42501'); await no(call(who, 'zz_again', 'who', 1), '42501'); await no(call(who, 'zz_card_add', 'who', 'x'), '42501'); await no(call(who, 'zz_date', null, null), '42501') }
  await no(as(null, 'select public.zz_games()', [], 'anon'), '42501')
  for (const t of ['rounds', 'plays', 'cards']) await no(as(A, `select * from zz.${t}`), '42501')
  await no(as(A, `select zz.new_round('who', 1)`), '42501')
  await no(play(A, 'who', 1, 0, [1]), '23514'); await no(play(A, 'who', 1, 0, { x: 'y'.repeat(60100) }), '23514'); await no(play(A, 'who', 1, 100, {}), '23514'); await no(play(A, 'nope', 1, 0, {}), '22023')
})
test('last here: both see it, or neither', async () => {
  const { db, call } = await setup()
  assert.deepEqual(await call(A, 'zz_here', null), { show: true, seen: null })
  assert.ok(Math.abs(new Date((await call(B, 'zz_here', null)).seen) - Date.now()) < 5000)
  assert.doesNotMatch(JSON.stringify(await call(B, 'zz_home')), /seen_at|show_seen/)
  assert.deepEqual(await call(A, 'zz_here', false), { show: false, seen: null }, 'whoever hides sees nothing either')
  assert.deepEqual(await call(B, 'zz_here', null), { show: true, seen: null })
  assert.equal((await db.query(`select seen_at from zz.members where user_id = '${A}'`)).rows[0].seen_at, null, 'hidden means not stored')
  assert.ok((await call(A, 'zz_here', true)).seen); await no(call(X, 'zz_here', null), '42501')
})
