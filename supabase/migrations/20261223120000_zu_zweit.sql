-- "Zu zweit": everything lives in the schema zz, which the Data API does not expose.
-- The site only calls the functions public.zz_*; each one first checks that the caller is one of the two.
create schema zz;

create table zz.config (
  one boolean primary key default true check (one),
  zone text not null default 'Europe/Zurich',
  meet date,
  push_url text, push_key text, push_secret text, vapid jsonb
);
comment on table zz.config is 'One row. zone decides what "today" is for both.';
insert into zz.config default values;

-- No cascade: removing an account must never silently take the diary with it.
create table zz.members (
  user_id uuid primary key references auth.users (id),
  seat smallint not null unique check (seat in (1, 2)),
  name text not null default '' check (length(name) <= 40),
  lang text not null default 'de' check (lang in ('de', 'en')),
  mood text check (mood in ('happy', 'calm', 'love', 'tired', 'busy', 'sad', 'sick', 'miss')),
  mood_at timestamptz,
  place text check (length(place) <= 80),
  lat numeric(4, 1), lon numeric(4, 1),
  zone text
);
create table zz.days (day date primary key, q integer check (q between 0 and 100000));
create table zz.answers (
  day date not null references zz.days (day), user_id uuid not null references zz.members (user_id),
  text text not null, at timestamptz not null default now(), primary key (day, user_id)
);
create table zz.photos (
  day date not null references zz.days (day), user_id uuid not null references zz.members (user_id),
  path text not null unique, note text not null default '' check (length(note) <= 200), at timestamptz not null default now(), primary key (day, user_id)
);
create table zz.letters (
  id uuid primary key default gen_random_uuid(),
  from_user uuid not null references zz.members (user_id),
  title text not null check (length(btrim(title)) between 1 and 80),
  body text not null check (length(btrim(body)) between 1 and 10000),
  not_before date,
  created_at timestamptz not null default now(),
  opened_at timestamptz
);
create table zz.nudges (id bigint generated always as identity primary key, from_user uuid not null references zz.members (user_id), at timestamptz not null default now());
create index nudges_from on zz.nudges (from_user, at desc);
create table zz.devices (
  endpoint text primary key check (length(endpoint) < 1000 and endpoint ~ '^https://(web\.push\.apple\.com|[a-z0-9.-]+\.push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)/'),
  user_id uuid not null references zz.members (user_id) on delete cascade,
  p256dh text not null check (length(p256dh) between 80 and 100),
  auth text not null check (length(auth) between 16 and 40)
);
alter table zz.config enable row level security;
alter table zz.members enable row level security;
alter table zz.days enable row level security;
alter table zz.answers enable row level security;
alter table zz.photos enable row level security;
alter table zz.letters enable row level security;
alter table zz.nudges enable row level security;
alter table zz.devices enable row level security;

-- ---- who is asking ----
create function zz.is_member() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from zz.members m where m.user_id = (select auth.uid()))
$$;
create function zz.me() returns uuid language plpgsql stable security definer set search_path = '' as $$
begin
  if not zz.is_member() then raise exception 'Not a member.' using errcode = '42501'; end if;
  return auth.uid();
end $$;
create function zz.other() returns uuid language sql stable security definer set search_path = '' as $$
  select m.user_id from zz.members m where m.user_id <> zz.me()
$$;
create function zz.today() returns date language sql stable security definer set search_path = '' as $$
  select (now() at time zone c.zone)::date from zz.config c
$$;

-- ---- messages: only a kind and a person leave the database ----
create function zz.tell(p_kind text) returns void language plpgsql volatile security definer set search_path = '' as $$
declare c zz.config; o uuid := zz.other();
begin
  select * into c from zz.config;
  if c.push_url is null or not exists (select 1 from zz.devices d where d.user_id = o) then return; end if;
  perform net.http_post(url := c.push_url, body := jsonb_build_object('to', o, 'kind', p_kind), timeout_milliseconds := 15000,
    headers := jsonb_build_object('Content-Type', 'application/json', 'apikey', c.push_key, 'x-zz', c.push_secret));
end $$;

-- ---- one day, as the caller may see it ----
create function zz.entry(p_day date) returns jsonb language sql stable security definer set search_path = '' as $$
  with who as (select zz.me() as me),
  a as (select max(x.text) filter (where x.user_id = w.me) as mine, max(x.text) filter (where x.user_id <> w.me) as theirs from who w left join zz.answers x on x.day = p_day),
  p as (select (jsonb_agg(jsonb_build_object('path', x.path, 'note', x.note)) filter (where x.user_id = w.me)) -> 0 as mine,
               (jsonb_agg(jsonb_build_object('path', x.path, 'note', x.note)) filter (where x.user_id <> w.me)) -> 0 as theirs from who w left join zz.photos x on x.day = p_day)
  select jsonb_build_object('day', p_day, 'q', (select d.q from zz.days d where d.day = p_day),
    'answer', jsonb_build_object('mine', a.mine, 'theirs_in', a.theirs is not null, 'theirs', case when a.mine is not null then a.theirs end),
    'photo', jsonb_build_object('mine', p.mine, 'theirs_in', p.theirs is not null, 'theirs', case when p.mine is not null then p.theirs end))
  from a, p
$$;
-- Locks the day, so two phones at the same moment come one after the other.
create function zz.take_day(p_day date) returns void language plpgsql volatile security definer set search_path = '' as $$
begin
  if p_day is null or p_day > zz.today() or p_day < date '2026-12-01' then raise exception 'Not a day to fill.' using errcode = '22023'; end if;
  insert into zz.days (day) values (p_day) on conflict do nothing;
  perform 1 from zz.days d where d.day = p_day for update;
end $$;

create function zz.answer(p_day date, p_q integer, p_text text) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := zz.me(); txt text := btrim(p_text, E' \n\r\t'); n integer; had boolean;
begin
  if txt is null or length(txt) not between 1 and 2000 then raise exception 'Empty or too long.' using errcode = '22023'; end if;
  perform zz.take_day(p_day);
  select count(*), coalesce(bool_or(a.user_id = me), false) into n, had from zz.answers a where a.day = p_day;
  if n = 2 then raise exception 'Both are in.' using errcode = 'ZZ001'; end if;
  update zz.days d set q = coalesce(d.q, p_q) where d.day = p_day;
  insert into zz.answers as a (day, user_id, text) values (p_day, me, txt) on conflict (day, user_id) do update set text = txt, at = now();
  if not had then perform zz.tell(case when n = 1 then 'answer_open' else 'answer_waiting' end); end if;
  return zz.entry(p_day);
end $$;

create function zz.photo(p_day date, p_path text, p_note text) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := zz.me(); n integer; had boolean;
begin
  if p_path is null or split_part(p_path, '/', 1) <> me::text or not exists (select 1 from storage.objects o where o.bucket_id = 'zz-photos' and o.name = p_path) then
    raise exception 'No such photo.' using errcode = '22023'; end if;
  perform zz.take_day(p_day);
  select count(*), coalesce(bool_or(p.user_id = me), false) into n, had from zz.photos p where p.day = p_day;
  if n = 2 then raise exception 'Both are in.' using errcode = 'ZZ001'; end if;
  insert into zz.photos as p (day, user_id, path, note) values (p_day, me, p_path, btrim(coalesce(p_note, ''))) on conflict (day, user_id) do update set path = excluded.path, note = excluded.note, at = now();
  if not had then perform zz.tell(case when n = 1 then 'photo_open' else 'photo_waiting' end); end if;
  return zz.entry(p_day);
end $$;

create function zz.home() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := zz.me(); o uuid := zz.other(); c zz.config; d date := zz.today(); since timestamptz;
begin
  select * into c from zz.config;
  since := d::timestamp at time zone c.zone;
  return jsonb_build_object('today', d, 'zone', c.zone, 'meet', c.meet,
    'me', (select to_jsonb(m) - 'user_id' - 'seat' || jsonb_build_object('id', m.user_id) from zz.members m where m.user_id = me),
    'partner', (select to_jsonb(m) - 'user_id' - 'seat' from zz.members m where m.user_id = o),
    'day', zz.entry(d),
    'letters_new', (select count(*) from zz.letters l where l.from_user = o and l.opened_at is null and (l.not_before is null or l.not_before <= d)),
    'thoughts', jsonb_build_object(
      'got', (select count(*) from zz.nudges n where n.from_user = o and n.at >= since),
      'sent', (select count(*) from zz.nudges n where n.from_user = me and n.at >= since),
      'got_at', (select max(n.at) from zz.nudges n where n.from_user = o)));
end $$;

create function zz.days_list(p_before date) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform zz.me();
  return coalesce((select jsonb_agg(zz.entry(x.day) order by x.day desc) from (
    select d.day from zz.days d where (p_before is null or d.day < p_before)
      and (exists (select 1 from zz.answers a where a.day = d.day) or exists (select 1 from zz.photos p where p.day = d.day))
    order by d.day desc limit 20) x), '[]'::jsonb);
end $$;

create function zz.save_me(p jsonb) returns void language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := zz.me();
begin
  if p ->> 'zone' is not null and not exists (select 1 from pg_catalog.pg_timezone_names z where z.name = p ->> 'zone') then raise exception 'Unknown time zone.' using errcode = '22023'; end if;
  update zz.members m set
    name = case when p ? 'name' then btrim(coalesce(p ->> 'name', '')) else m.name end,
    lang = coalesce(p ->> 'lang', m.lang),
    mood = case when p ? 'mood' then p ->> 'mood' else m.mood end,
    mood_at = case when p ? 'mood' then now() else m.mood_at end,
    place = case when p ? 'place' then p ->> 'place' else m.place end,
    lat = case when p ? 'lat' then (p ->> 'lat')::numeric else m.lat end,
    lon = case when p ? 'lon' then (p ->> 'lon')::numeric else m.lon end,
    zone = case when p ? 'zone' then p ->> 'zone' else m.zone end
  where m.user_id = me;
end $$;
create function zz.set_meet(p_day date) returns void language plpgsql volatile security definer set search_path = '' as $$
begin perform zz.me(); update zz.config set meet = p_day where one; end $$;

create function zz.nudge() returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := zz.me();
begin
  perform 1 from zz.members m where m.user_id = me for update;
  if exists (select 1 from zz.nudges n where n.from_user = me and n.at > now() - interval '1 minute') then return false; end if;
  insert into zz.nudges (from_user) values (me);
  perform zz.tell('thought');
  return true;
end $$;

-- ---- letters ----
create function zz.letter(l zz.letters, me uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', l.id, 'title', l.title, 'mine', l.from_user = me, 'not_before', l.not_before, 'created_at', l.created_at, 'opened_at', l.opened_at,
    'body', case when l.from_user = me or l.opened_at is not null then l.body end)
$$;
create function zz.letters_list() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := zz.me();
begin return coalesce((select jsonb_agg(zz.letter(l, me) order by l.created_at desc) from zz.letters l), '[]'::jsonb); end $$;
create function zz.write_letter(p_title text, p_body text, p_from date) returns uuid language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := zz.me(); new_id uuid;
begin
  insert into zz.letters (from_user, title, body, not_before) values (me, btrim(p_title), btrim(p_body, E' \n\r\t'), p_from) returning id into new_id;
  perform zz.tell('letter');
  return new_id;
end $$;
create function zz.open_letter(p_id uuid) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := zz.me(); l zz.letters;
begin
  select * into l from zz.letters x where x.id = p_id and x.from_user <> me for update;
  if not found then raise exception 'No such letter.' using errcode = '22023'; end if;
  if l.opened_at is null then
    if l.not_before > zz.today() then raise exception 'Too early.' using errcode = 'ZZ002'; end if;
    update zz.letters x set opened_at = now() where x.id = p_id returning * into l;
    perform zz.tell('letter_opened');
  end if;
  return zz.letter(l, me);
end $$;
create function zz.delete_letter(p_id uuid) returns void language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := zz.me();
begin
  delete from zz.letters l where l.id = p_id and l.from_user = me and l.opened_at is null;
  if not found then raise exception 'Not yours, or already opened.' using errcode = '22023'; end if;
end $$;

-- ---- devices ----
create function zz.push_on(p_endpoint text, p_p256dh text, p_auth text) returns void language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := zz.me();
begin
  insert into zz.devices as d (endpoint, user_id, p256dh, auth) values (p_endpoint, me, p_p256dh, p_auth)
    on conflict (endpoint) do update set user_id = me, p256dh = p_p256dh, auth = p_auth;
end $$;
create function zz.push_off(p_endpoint text) returns void language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := zz.me();
begin delete from zz.devices d where d.endpoint = p_endpoint and d.user_id = me; end $$;
create function zz.push_key() returns text language plpgsql stable security definer set search_path = '' as $$
begin perform zz.me(); return (select c.vapid ->> 'public' from zz.config c); end $$;
-- For the function zz-push only. name is who the message is from.
create function zz.push_job(p_secret text, p_to uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('vapid', c.vapid, 'lang', m.lang, 'name', coalesce((select o.name from zz.members o where o.user_id <> m.user_id), ''),
    'devices', coalesce((select jsonb_agg(jsonb_build_object('endpoint', d.endpoint, 'p256dh', d.p256dh, 'auth', d.auth)) from zz.devices d where d.user_id = m.user_id), '[]'::jsonb))
  from zz.config c, zz.members m where c.push_secret = p_secret and m.user_id = p_to
$$;
create function zz.push_vapid(p_secret text, p_vapid jsonb) returns jsonb language sql volatile security definer set search_path = '' as $$
  update zz.config c set vapid = coalesce(c.vapid, p_vapid) where c.push_secret = p_secret returning c.vapid
$$;
create function zz.push_gone(p_secret text, p_endpoint text) returns void language sql volatile security definer set search_path = '' as $$
  delete from zz.devices d using zz.config c where c.push_secret = p_secret and d.endpoint = p_endpoint
$$;

-- ---- photo files ----
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('zz-photos', 'zz-photos', false, 5000000, array['image/jpeg']);
create function zz.may_see(p_path text) returns boolean language sql stable security definer set search_path = '' as $$
  select zz.is_member() and (split_part(p_path, '/', 1) = (select auth.uid())::text
    or exists (select 1 from zz.photos p join zz.photos mine on mine.day = p.day and mine.user_id = (select auth.uid()) where p.path = p_path))
$$;
create function zz.unused(p_path text) returns boolean language sql stable security definer set search_path = '' as $$
  select zz.is_member() and split_part(p_path, '/', 1) = (select auth.uid())::text and not exists (select 1 from zz.photos p where p.path = p_path)
$$;
create policy "zz: add own photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'zz-photos' and (storage.foldername(name))[1] = (select auth.uid())::text and (select zz.is_member()));
create policy "zz: see photos once both are in" on storage.objects for select to authenticated using (bucket_id = 'zz-photos' and zz.may_see(name));
create policy "zz: remove own unused photos" on storage.objects for delete to authenticated using (bucket_id = 'zz-photos' and zz.unused(name));

-- ---- what the site may call ----
create function public.zz_home() returns jsonb language sql stable security invoker set search_path = '' as $$ select zz.home() $$;
create function public.zz_days(p_before date) returns jsonb language sql stable security invoker set search_path = '' as $$ select zz.days_list(p_before) $$;
create function public.zz_answer(p_day date, p_q integer, p_text text) returns jsonb language sql volatile security invoker set search_path = '' as $$ select zz.answer(p_day, p_q, p_text) $$;
create function public.zz_photo(p_day date, p_path text, p_note text) returns jsonb language sql volatile security invoker set search_path = '' as $$ select zz.photo(p_day, p_path, p_note) $$;
create function public.zz_save_me(p jsonb) returns void language sql volatile security invoker set search_path = '' as $$ select zz.save_me(p) $$;
create function public.zz_meet(p_day date) returns void language sql volatile security invoker set search_path = '' as $$ select zz.set_meet(p_day) $$;
create function public.zz_nudge() returns boolean language sql volatile security invoker set search_path = '' as $$ select zz.nudge() $$;
create function public.zz_letters() returns jsonb language sql stable security invoker set search_path = '' as $$ select zz.letters_list() $$;
create function public.zz_write_letter(p_title text, p_body text, p_from date) returns uuid language sql volatile security invoker set search_path = '' as $$ select zz.write_letter(p_title, p_body, p_from) $$;
create function public.zz_open_letter(p_id uuid) returns jsonb language sql volatile security invoker set search_path = '' as $$ select zz.open_letter(p_id) $$;
create function public.zz_delete_letter(p_id uuid) returns void language sql volatile security invoker set search_path = '' as $$ select zz.delete_letter(p_id) $$;
create function public.zz_push_on(p_endpoint text, p_p256dh text, p_auth text) returns void language sql volatile security invoker set search_path = '' as $$ select zz.push_on(p_endpoint, p_p256dh, p_auth) $$;
create function public.zz_push_off(p_endpoint text) returns void language sql volatile security invoker set search_path = '' as $$ select zz.push_off(p_endpoint) $$;
create function public.zz_push_key() returns text language sql stable security invoker set search_path = '' as $$ select zz.push_key() $$;
create function public.zz_push_job(p_secret text, p_to uuid) returns jsonb language sql stable security invoker set search_path = '' as $$ select zz.push_job(p_secret, p_to) $$;
create function public.zz_push_vapid(p_secret text, p_vapid jsonb) returns jsonb language sql volatile security invoker set search_path = '' as $$ select zz.push_vapid(p_secret, p_vapid) $$;
create function public.zz_push_gone(p_secret text, p_endpoint text) returns void language sql volatile security invoker set search_path = '' as $$ select zz.push_gone(p_secret, p_endpoint) $$;

-- Nothing by default; then exactly what is needed.
revoke all on all functions in schema zz from public, anon, authenticated, service_role;
revoke all on all tables in schema zz from public, anon, authenticated, service_role;
grant usage on schema zz to authenticated, service_role;
grant execute on function zz.is_member(), zz.may_see(text), zz.unused(text), zz.home(), zz.days_list(date), zz.answer(date, integer, text), zz.photo(date, text, text), zz.save_me(jsonb), zz.set_meet(date), zz.nudge(),
  zz.letters_list(), zz.write_letter(text, text, date), zz.open_letter(uuid), zz.delete_letter(uuid), zz.push_on(text, text, text), zz.push_off(text), zz.push_key() to authenticated;
grant execute on function zz.push_job(text, uuid), zz.push_vapid(text, jsonb), zz.push_gone(text, text) to service_role;
do $$ declare f regprocedure; begin
  for f in select p.oid::regprocedure from pg_catalog.pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'zz\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated, service_role', f);
    execute format('grant execute on function %s to %I', f, case when f::text ~ 'zz_push_(job|vapid|gone)' then 'service_role' else 'authenticated' end);
  end loop;
end $$;
