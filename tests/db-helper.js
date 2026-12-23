import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { after } from 'node:test'
import { PGlite } from '@electric-sql/pglite'

export const A = '00000000-0000-0000-0000-00000000000a', B = '00000000-0000-0000-0000-00000000000b', X = '00000000-0000-0000-0000-00000000000c'
// The parts of Supabase that the migration leans on.
const STUB = `
create role anon; create role authenticated; create role service_role bypassrls;
create schema auth; create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
grant usage on schema auth to anon, authenticated, service_role;
create schema storage;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, unique (bucket_id, name));
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
grant usage on schema storage to anon, authenticated; grant select, insert, update, delete on storage.objects to anon, authenticated;
create schema net; create table net.sent (body jsonb);
create function net.http_post(url text, body jsonb, headers jsonb, timeout_milliseconds integer) returns bigint language sql as $$ insert into net.sent values (body); select 1::bigint $$;
create schema realtime; create table realtime.messages (id bigint generated always as identity, topic text, extension text, payload jsonb); alter table realtime.messages enable row level security;
create function realtime.topic() returns text language sql stable as $$ select current_setting('test.topic', true) $$;
grant usage on schema realtime to anon, authenticated; grant select, insert on realtime.messages to anon, authenticated;
insert into auth.users values ('${A}', 'ana@example.com'), ('${B}', 'ben@example.com'), ('${X}', 'x@example.com');`

// Built once per file, then copied, so every test still starts clean.
let base
const open = []
after(() => Promise.all(open.map(db => db.close()))) // otherwise the test run never ends
async function template() {
  const db = new PGlite()
  await db.exec(STUB)
  for (const f of readdirSync('supabase/migrations').sort()) await db.exec(readFileSync(`supabase/migrations/${f}`, 'utf8'))
  await db.exec(`insert into zz.members (user_id, seat, name, lang, admin) values ('${A}', 1, 'Ana', 'de', true), ('${B}', 2, 'Ben', 'en', false)`)
  const dump = await db.dumpDataDir('none')
  await db.close()
  return dump
}
export async function fresh() {
  const db = new PGlite({ loadDataDir: await (base ??= template()) })
  open.push(db)
  const as = async (uid, sql, args = [], role = 'authenticated') => {
    await db.exec(`select set_config('test.uid', '${uid ?? ''}', false); set role ${role}`)
    try { return (await db.query(sql, args)).rows } finally { await db.exec('reset role') }
  }
  const call = async (uid, fn, ...args) => (await as(uid, `select public.${fn}(${args.map((_, i) => `$${i + 1}`)}) as r`, args))[0].r
  const today = (await db.query('select zz.today()::text as d')).rows[0].d
  const before = n => new Date(Date.parse(today) - n * 864e5).toISOString().slice(0, 10)
  const file = async (uid, name) => as(uid, `insert into storage.objects (bucket_id, name) values ('zz-photos', $1)`, [name])
  const seen = async uid => (await as(uid, `select name from storage.objects order by name`)).map(r => r.name)
  return { db, as, call, today, before, file, seen }
}
export const no = (p, code) => assert.rejects(p, e => (assert.equal(e.code, code, e.message), true))
