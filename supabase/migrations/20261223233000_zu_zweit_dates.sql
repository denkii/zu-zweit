-- Fourth step of "Zu zweit": virtual dates. Twelve small games that work together or one after the other, own cards, an agreed time,
-- and when each was last here. That one is mutual: whoever hides it does not see it of the other either.
-- Only adds things. What the other one played is held back until both are in; the solution of a riddle until one has guessed.
alter table zz.config add column date_at timestamptz;
alter table zz.config add column date_text text check (length(btrim(date_text)) between 1 and 80);

alter table zz.members add column seen_at timestamptz;
alter table zz.members add column show_seen boolean not null default true;
-- "I am here." p_show: true or false changes whether the other one may see it; null leaves it.
create function zz.here(p_show boolean) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := zz.me(); mine boolean;
begin
  update zz.members m set show_seen = coalesce(p_show, m.show_seen), seen_at = case when coalesce(p_show, m.show_seen) then now() end where m.user_id = me returning m.show_seen into mine;
  return jsonb_build_object('show', mine, 'seen', case when mine then (select o.seen_at from zz.members o where o.user_id <> me and o.show_seen) end);
end $$;

create function zz.is_game(p_game text) returns boolean language sql immutable set search_path = '' as $$
  select coalesce(p_game in ('who', 'know', 'twin', 'rps', 'clock', 'stars', 'lie', 'emoji', 'draw', 'four', 'memory', 'story'), false)
$$;
-- In these the two take turns and see everything at once.
create function zz.in_turns(p_game text) returns boolean language sql immutable set search_path = '' as $$ select p_game in ('four', 'memory', 'story') $$;
-- How many own cards fit into one round.
create function zz.room_for(p_game text) returns integer language sql immutable set search_path = '' as $$
  select case p_game when 'who' then 8 when 'know' then 6 when 'twin' then 5 when 'story' then 1 else 0 end
$$;
create table zz.rounds (
  game text not null check (zz.is_game(game)), no integer not null check (no > 0), week date not null, done_at timestamptz, primary key (game, no)
);
create table zz.plays (
  game text not null, no integer not null, step integer not null check (step between 0 and 99), user_id uuid not null references zz.members (user_id),
  data jsonb not null check (jsonb_typeof(data) = 'object' and length(data::text) <= 60000), at timestamptz not null default now(),
  primary key (game, no, step, user_id), foreign key (game, no) references zz.rounds (game, no)
);
create index plays_user on zz.plays (user_id, at desc);
create table zz.cards (
  id uuid primary key default gen_random_uuid(), by_user uuid not null references zz.members (user_id), game text not null check (zz.room_for(game) > 0),
  text text not null check (length(btrim(text)) between 1 and 140), at timestamptz not null default now(), no integer
);
comment on column zz.cards.no is 'The round it was dealt into; empty while it waits.';
alter table zz.rounds enable row level security;
alter table zz.plays enable row level security;
alter table zz.cards enable row level security;

create function zz.week() returns date language sql stable security definer set search_path = '' as $$ select date_trunc('week', zz.today()::timestamp)::date $$;
create function zz.started(p_game text, p_no integer) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from zz.plays p where p.game = p_game and p.no = p_no)
$$;
-- Opens the round after p_no. Own cards that nobody got to see played wait for the new one again.
create function zz.new_round(p_game text, p_no integer) returns zz.rounds language plpgsql volatile security definer set search_path = '' as $$
declare r zz.rounds;
begin
  if not zz.started(p_game, p_no) then update zz.cards c set no = null where c.game = p_game and c.no = p_no; end if;
  insert into zz.rounds (game, no, week) values (p_game, p_no + 1, zz.week()) returning * into r;
  update zz.cards c set no = r.no where c.id in (select x.id from zz.cards x where x.game = p_game and x.no is null order by x.at, x.id limit zz.room_for(p_game));
  return r;
end $$;
-- The round of now. A new week brings a new one, except in the middle of a game.
create function zz.round_now(p_game text) returns zz.rounds language plpgsql volatile security definer set search_path = '' as $$
declare r zz.rounds;
begin
  if not zz.is_game(p_game) then raise exception 'No such game.' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtext('zz.game.' || p_game));
  select * into r from zz.rounds x where x.game = p_game order by x.no desc limit 1;
  if r.no is null then return zz.new_round(p_game, 0); end if;
  if r.week < zz.week() and (r.done_at is not null or not exists (select 1 from zz.plays p where p.game = p_game and p.no = r.no and p.at > now() - interval '7 days')) then
    return zz.new_round(p_game, r.no); end if;
  return r;
end $$;
create function zz.round_json(r zz.rounds) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := zz.me();
begin
  return jsonb_build_object('no', r.no, 'done', r.done_at is not null,
    'cards', coalesce((select jsonb_agg(c.text order by c.at, c.id) from zz.cards c where c.game = r.game and c.no = r.no), '[]'::jsonb),
    'moves', case when zz.in_turns(r.game) then coalesce((select jsonb_agg(jsonb_build_object('mine', p.user_id = me, 'data', p.data) order by p.step) from zz.plays p where p.game = r.game and p.no = r.no), '[]'::jsonb) end,
    'steps', case when not zz.in_turns(r.game) then coalesce((select jsonb_agg(jsonb_build_object('step', s.step, 'mine', s.mine, 'theirs_in', s.theirs is not null,
        'theirs', case when s.mine is null then null when s.guessed then s.theirs else s.theirs - 'secret' end) order by s.step)
      from (select p.step, (jsonb_agg(p.data) filter (where p.user_id = me)) -> 0 as mine, (jsonb_agg(p.data) filter (where p.user_id <> me)) -> 0 as theirs,
          exists (select 1 from zz.plays g where g.game = r.game and g.no = r.no and g.user_id = me and g.step = p.step + 1) as guessed
        from zz.plays p where p.game = r.game and p.no = r.no group by p.step) s), '[]'::jsonb) end);
end $$;

create function zz.games() returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := zz.me(); g text; out jsonb := '{}';
begin
  foreach g in array array['who', 'know', 'twin', 'rps', 'clock', 'stars', 'lie', 'emoji', 'draw', 'four', 'memory', 'story'] loop
    out := out || jsonb_build_object(g, zz.round_json(zz.round_now(g))); end loop;
  return jsonb_build_object('week', zz.week(), 'first', (select m.seat = 1 from zz.members m where m.user_id = me), 'games', out,
    'cards', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'game', c.game, 'text', c.text) order by c.at desc, c.id) from zz.cards c where c.by_user = me and c.no is null), '[]'::jsonb));
end $$;
create function zz.play(p_game text, p_no integer, p_step integer, p_data jsonb, p_last boolean) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := zz.me(); r zz.rounds := zz.round_now(p_game); quiet boolean;
begin
  if r.no is distinct from p_no or r.done_at is not null then raise exception 'This round is over.' using errcode = 'ZZ001'; end if;
  if zz.in_turns(p_game) then
    if p_step is distinct from (select count(*)::integer from zz.plays p where p.game = p_game and p.no = p_no)
      or exists (select 1 from zz.plays p where p.game = p_game and p.no = p_no and p.step = p_step - 1 and p.user_id = me) then raise exception 'Not your turn.' using errcode = 'ZZ001'; end if;
  elsif exists (select 1 from zz.plays p where p.game = p_game and p.no = p_no and p.step = p_step and p.user_id = me) then raise exception 'Already played.' using errcode = 'ZZ001';
  end if;
  quiet := exists (select 1 from zz.plays p where p.user_id = me and p.at > now() - interval '30 minutes');
  insert into zz.plays (game, no, step, user_id, data) values (p_game, p_no, p_step, me, p_data);
  if p_last and (zz.in_turns(p_game) or exists (select 1 from zz.plays p where p.game = p_game and p.no = p_no and p.step = p_step and p.user_id <> me)) then
    update zz.rounds x set done_at = now() where x.game = p_game and x.no = p_no returning * into r; end if;
  if not quiet then perform zz.tell('play'); end if;
  return zz.round_json(r);
end $$;
-- Another round at once. Both may tap it: the second tap finds the new round already there.
create function zz.again(p_game text, p_no integer) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := zz.me(); r zz.rounds := zz.round_now(p_game);
begin
  if r.no = p_no then r := zz.new_round(p_game, p_no); end if;
  return zz.round_json(r);
end $$;
create function zz.card_add(p_game text, p_text text) returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := zz.me(); r zz.rounds := zz.round_now(p_game); now_already boolean;
begin
  perform 1 from zz.config where one for update;
  if (select count(*) from zz.cards c where c.by_user = me and c.no is null) >= 60 then raise exception 'Enough cards are waiting.' using errcode = 'ZZ003'; end if;
  now_already := not zz.started(p_game, r.no) and (select count(*) from zz.cards c where c.game = p_game and c.no = r.no) < zz.room_for(p_game);
  insert into zz.cards (by_user, game, text, no) values (me, p_game, btrim(p_text), case when now_already then r.no end);
  return now_already;
end $$;
create function zz.card_delete(p_id uuid) returns void language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := zz.me();
begin delete from zz.cards c where c.id = p_id and c.by_user = me and c.no is null; end $$;
create function zz.set_date(p_at timestamptz, p_text text) returns void language plpgsql volatile security definer set search_path = '' as $$
begin
  perform zz.me();
  if p_at < now() - interval '1 hour' or p_at > now() + interval '1 year' then raise exception 'Not a time for a date.' using errcode = '22023'; end if;
  update zz.config set date_at = p_at, date_text = case when p_at is not null then nullif(btrim(p_text), '') end where one;
  if p_at is not null then perform zz.tell('date'); end if;
end $$;

create or replace function zz.home() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := zz.me(); o uuid := zz.other(); c zz.config; d date := zz.today(); start timestamptz;
begin
  select * into c from zz.config;
  start := d::timestamp at time zone c.zone;
  return jsonb_build_object('today', d, 'zone', c.zone, 'meet', c.meet, 'since', c.since,
    'date', case when c.date_at > now() - interval '3 hours' then jsonb_build_object('at', c.date_at, 'text', c.date_text) end,
    'me', (select to_jsonb(m) - 'user_id' - 'seat' - 'seen_at' - 'show_seen' || jsonb_build_object('id', m.user_id) from zz.members m where m.user_id = me),
    'partner', (select to_jsonb(m) - 'user_id' - 'seat' - 'seen_at' - 'show_seen' - 'style' || jsonb_build_object('seal', jsonb_build_object('wax', m.style -> 'wax', 'sign', m.style -> 'sign')) from zz.members m where m.user_id = o),
    'day', zz.entry(d),
    'letters_new', (select count(*) from zz.letters l where l.from_user = o and l.opened_at is null and (l.not_before is null or l.not_before <= d)),
    'thoughts', jsonb_build_object(
      'got', (select count(*) from zz.nudges n where n.from_user = o and n.at >= start),
      'sent', (select count(*) from zz.nudges n where n.from_user = me and n.at >= start),
      'got_at', (select max(n.at) from zz.nudges n where n.from_user = o)));
end $$;

create function public.zz_here(p_show boolean) returns jsonb language sql volatile security invoker set search_path = '' as $$ select zz.here(p_show) $$;
create function public.zz_games() returns jsonb language sql volatile security invoker set search_path = '' as $$ select zz.games() $$;
create function public.zz_play(p_game text, p_no integer, p_step integer, p_data jsonb, p_last boolean) returns jsonb language sql volatile security invoker set search_path = '' as $$ select zz.play(p_game, p_no, p_step, p_data, p_last) $$;
create function public.zz_again(p_game text, p_no integer) returns jsonb language sql volatile security invoker set search_path = '' as $$ select zz.again(p_game, p_no) $$;
create function public.zz_card_add(p_game text, p_text text) returns boolean language sql volatile security invoker set search_path = '' as $$ select zz.card_add(p_game, p_text) $$;
create function public.zz_card_delete(p_id uuid) returns void language sql volatile security invoker set search_path = '' as $$ select zz.card_delete(p_id) $$;
create function public.zz_date(p_at timestamptz, p_text text) returns void language sql volatile security invoker set search_path = '' as $$ select zz.set_date(p_at, p_text) $$;

revoke all on zz.rounds, zz.plays, zz.cards from public, anon, authenticated, service_role;
do $$ declare f regprocedure; n text; begin
  for f, n in select p.oid::regprocedure, p.proname from pg_catalog.pg_proc p where (p.pronamespace = 'zz'::regnamespace and p.proname in ('here', 'is_game', 'in_turns', 'room_for', 'week', 'started', 'new_round', 'round_now', 'round_json', 'games', 'play', 'again', 'card_add', 'card_delete', 'set_date'))
    or (p.pronamespace = 'public'::regnamespace and p.proname in ('zz_here', 'zz_games', 'zz_play', 'zz_again', 'zz_card_add', 'zz_card_delete', 'zz_date')) loop
    execute format('revoke all on function %s from public, anon, authenticated, service_role', f);
    if n not in ('is_game', 'in_turns', 'room_for', 'week', 'started', 'new_round', 'round_now', 'round_json') then execute format('grant execute on function %s to authenticated', f); end if;
  end loop;
end $$;
