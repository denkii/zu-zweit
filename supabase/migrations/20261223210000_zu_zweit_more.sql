-- Second step of "Zu zweit": plans for later, the day it began, own questions, stars for every day, an admin area with email, and a live room.
-- Only adds things. The admin sees numbers and own emails, never hidden answers or closed letters.
alter table zz.config add column since date;
alter table zz.members add column admin boolean not null default false;
alter table zz.days add column ask text check (length(btrim(ask)) between 1 and 300);
create table zz.plans (
  id uuid primary key default gen_random_uuid(), by_user uuid not null references zz.members (user_id),
  text text not null check (length(btrim(text)) between 1 and 120), created_at timestamptz not null default now(), done_at timestamptz
);
create table zz.mails (
  id uuid primary key default gen_random_uuid(), from_user uuid not null references zz.members (user_id), to_user uuid not null references zz.members (user_id),
  subject text not null check (length(btrim(subject)) between 1 and 150), at timestamptz not null default now(), state text not null default 'new' check (state in ('new', 'sending', 'sent', 'failed'))
);
create index mails_at on zz.mails (at desc);
alter table zz.plans enable row level security;
alter table zz.mails enable row level security;

create function zz.boss() returns uuid language plpgsql stable security definer set search_path = '' as $$
declare me uuid := zz.me();
begin
  if not exists (select 1 from zz.members m where m.user_id = me and m.admin) then raise exception 'Not an admin.' using errcode = '42501'; end if;
  return me;
end $$;

create or replace function zz.entry(p_day date) returns jsonb language sql stable security definer set search_path = '' as $$
  with who as (select zz.me() as me),
  a as (select max(x.text) filter (where x.user_id = w.me) as mine, max(x.text) filter (where x.user_id <> w.me) as theirs from who w left join zz.answers x on x.day = p_day),
  p as (select max(x.path) filter (where x.user_id = w.me) as mine,
               max(x.path) filter (where x.user_id <> w.me) as theirs from who w left join zz.photos x on x.day = p_day)
  select jsonb_build_object('day', p_day, 'q', (select d.q from zz.days d where d.day = p_day), 'ask', (select d.ask from zz.days d where d.day = p_day),
    'answer', jsonb_build_object('mine', a.mine, 'theirs_in', a.theirs is not null, 'theirs', case when a.mine is not null then a.theirs end),
    'photo', jsonb_build_object('mine', p.mine, 'theirs_in', p.theirs is not null, 'theirs', case when p.mine is not null then p.theirs end))
  from a, p
$$;
create or replace function zz.home() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := zz.me(); o uuid := zz.other(); c zz.config; d date := zz.today(); start timestamptz;
begin
  select * into c from zz.config;
  start := d::timestamp at time zone c.zone;
  return jsonb_build_object('today', d, 'zone', c.zone, 'meet', c.meet, 'since', c.since,
    'me', (select to_jsonb(m) - 'user_id' - 'seat' || jsonb_build_object('id', m.user_id) from zz.members m where m.user_id = me),
    'partner', (select to_jsonb(m) - 'user_id' - 'seat' from zz.members m where m.user_id = o),
    'day', zz.entry(d),
    'letters_new', (select count(*) from zz.letters l where l.from_user = o and l.opened_at is null and (l.not_before is null or l.not_before <= d)),
    'thoughts', jsonb_build_object(
      'got', (select count(*) from zz.nudges n where n.from_user = o and n.at >= start),
      'sent', (select count(*) from zz.nudges n where n.from_user = me and n.at >= start),
      'got_at', (select max(n.at) from zz.nudges n where n.from_user = o)));
end $$;

create function zz.set_since(p_day date) returns void language plpgsql volatile security definer set search_path = '' as $$
begin
  perform zz.me();
  if p_day > zz.today() then raise exception 'Not yet.' using errcode = '22023'; end if;
  update zz.config set since = p_day where one;
end $$;
create function zz.stars() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform zz.me();
  return coalesce((select jsonb_agg(jsonb_build_object('day', x.day, 'level', x.level) order by x.day) from (
    select d.day, greatest((select count(*) from zz.answers a where a.day = d.day), (select count(*) from zz.photos p where p.day = d.day)) as level from zz.days d) x where x.level > 0), '[]'::jsonb);
end $$;

-- ---- plans ----
create function zz.plans_list() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := zz.me();
begin return coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'text', p.text, 'mine', p.by_user = me, 'done_at', p.done_at) order by p.done_at is not null, p.done_at desc, p.created_at desc) from zz.plans p), '[]'::jsonb); end $$;
create function zz.plan_add(p_text text) returns uuid language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := zz.me(); new_id uuid;
begin insert into zz.plans (by_user, text) values (me, btrim(p_text)) returning id into new_id; return new_id; end $$;
create function zz.plan_done(p_id uuid, p_done boolean) returns void language plpgsql volatile security definer set search_path = '' as $$
begin perform zz.me(); update zz.plans p set done_at = case when p_done then coalesce(p.done_at, now()) end where p.id = p_id; end $$;
create function zz.plan_delete(p_id uuid) returns void language plpgsql volatile security definer set search_path = '' as $$
begin perform zz.me(); delete from zz.plans p where p.id = p_id; end $$;

-- ---- admin ----
create function zz.set_ask(p_day date, p_text text) returns void language plpgsql volatile security definer set search_path = '' as $$
begin
  perform zz.boss();
  if p_day is null or p_day < zz.today() then raise exception 'Only from today on.' using errcode = '22023'; end if;
  insert into zz.days (day) values (p_day) on conflict do nothing;
  perform 1 from zz.days d where d.day = p_day for update;
  if exists (select 1 from zz.answers a where a.day = p_day) then raise exception 'Already answered.' using errcode = 'ZZ001'; end if;
  update zz.days d set ask = btrim(p_text) where d.day = p_day;
end $$;
create function zz.overview() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := zz.boss();
begin
  return jsonb_build_object(
    'people', (select jsonb_agg(jsonb_build_object('name', m.name, 'me', m.user_id = me, 'lang', m.lang,
      'devices', (select count(*) from zz.devices d where d.user_id = m.user_id), 'answers', (select count(*) from zz.answers a where a.user_id = m.user_id),
      'photos', (select count(*) from zz.photos p where p.user_id = m.user_id), 'letters', (select count(*) from zz.letters l where l.from_user = m.user_id),
      'thoughts', (select count(*) from zz.nudges n where n.from_user = m.user_id)) order by m.seat) from zz.members m),
    'asks', coalesce((select jsonb_agg(jsonb_build_object('day', d.day, 'ask', d.ask, 'open', not exists (select 1 from zz.answers a where a.day = d.day)) order by d.day) from zz.days d where d.ask is not null and d.day >= zz.today()), '[]'::jsonb),
    'mails', coalesce((select jsonb_agg(jsonb_build_object('subject', x.subject, 'to_me', x.to_user = me, 'at', x.at, 'state', x.state) order by x.at desc) from (select * from zz.mails m order by m.at desc limit 20) x), '[]'::jsonb),
    'mails_left', greatest(0, 20 - (select count(*) from zz.mails m where m.at > now() - interval '1 day')));
end $$;
create function zz.mail(p_to_me boolean, p_subject text) returns uuid language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := zz.boss(); new_id uuid;
begin
  perform 1 from zz.config where one for update;
  if (select count(*) from zz.mails m where m.at > now() - interval '1 day') >= 20 then raise exception 'Enough for today.' using errcode = 'ZZ003'; end if;
  insert into zz.mails (from_user, to_user, subject) values (me, case when p_to_me then me else zz.other() end, btrim(regexp_replace(p_subject, '[[:cntrl:]]+', ' ', 'g'))) returning id into new_id;
  return new_id;
end $$;
-- For the function zz-mail only: hands out an address exactly once per email.
create function zz.mail_job(p_id uuid) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare x zz.mails;
begin
  update zz.mails m set state = 'sending' where m.id = p_id and m.state = 'new' and m.at > now() - interval '5 minutes' returning * into x;
  if not found then return null; end if;
  return (select jsonb_build_object('email', u.email, 'name', m.name, 'lang', m.lang, 'from', f.name, 'subject', x.subject)
    from zz.members m join auth.users u on u.id = m.user_id, zz.members f where m.user_id = x.to_user and f.user_id = x.from_user);
end $$;
create function zz.mail_done(p_id uuid, p_ok boolean) returns void language sql volatile security definer set search_path = '' as $$
  update zz.mails m set state = case when p_ok then 'sent' else 'failed' end where m.id = p_id and m.state = 'sending'
$$;

-- ---- the live room: who is there right now, and where a finger touches the sky. Nothing of it is kept. ----
create policy "zz: listen in the room of the two" on realtime.messages for select to authenticated using (realtime.topic() = 'zz:us' and extension in ('broadcast', 'presence') and (select zz.is_member()));
create policy "zz: speak in the room of the two" on realtime.messages for insert to authenticated with check (realtime.topic() = 'zz:us' and extension in ('broadcast', 'presence') and (select zz.is_member()));

-- ---- what the site may call ----
create function public.zz_since(p_day date) returns void language sql volatile security invoker set search_path = '' as $$ select zz.set_since(p_day) $$;
create function public.zz_stars() returns jsonb language sql stable security invoker set search_path = '' as $$ select zz.stars() $$;
create function public.zz_plans() returns jsonb language sql stable security invoker set search_path = '' as $$ select zz.plans_list() $$;
create function public.zz_plan_add(p_text text) returns uuid language sql volatile security invoker set search_path = '' as $$ select zz.plan_add(p_text) $$;
create function public.zz_plan_done(p_id uuid, p_done boolean) returns void language sql volatile security invoker set search_path = '' as $$ select zz.plan_done(p_id, p_done) $$;
create function public.zz_plan_delete(p_id uuid) returns void language sql volatile security invoker set search_path = '' as $$ select zz.plan_delete(p_id) $$;
create function public.zz_ask(p_day date, p_text text) returns void language sql volatile security invoker set search_path = '' as $$ select zz.set_ask(p_day, p_text) $$;
create function public.zz_admin() returns jsonb language sql stable security invoker set search_path = '' as $$ select zz.overview() $$;
create function public.zz_mail(p_to_me boolean, p_subject text) returns uuid language sql volatile security invoker set search_path = '' as $$ select zz.mail(p_to_me, p_subject) $$;
create function public.zz_mail_job(p_id uuid) returns jsonb language sql volatile security invoker set search_path = '' as $$ select zz.mail_job(p_id) $$;
create function public.zz_mail_done(p_id uuid, p_ok boolean) returns void language sql volatile security invoker set search_path = '' as $$ select zz.mail_done(p_id, p_ok) $$;

revoke all on zz.plans, zz.mails from public, anon, authenticated, service_role;
do $$ declare f regprocedure; who text; begin
  for f in select p.oid::regprocedure from pg_catalog.pg_proc p where (p.pronamespace = 'zz'::regnamespace and p.proname in ('boss', 'set_since', 'stars', 'plans_list', 'plan_add', 'plan_done', 'plan_delete', 'set_ask', 'overview', 'mail', 'mail_job', 'mail_done'))
    or (p.pronamespace = 'public'::regnamespace and p.proname in ('zz_since', 'zz_stars', 'zz_plans', 'zz_plan_add', 'zz_plan_done', 'zz_plan_delete', 'zz_ask', 'zz_admin', 'zz_mail', 'zz_mail_job', 'zz_mail_done')) loop
    execute format('revoke all on function %s from public, anon, authenticated, service_role', f);
    who := case when f::text ~ 'mail_(job|done)' then 'service_role' when f::text ~ 'boss' then null else 'authenticated' end;
    if who is not null then execute format('grant execute on function %s to %I', f, who); end if;
  end loop;
end $$;
