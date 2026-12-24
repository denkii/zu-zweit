-- Fifth step of "Zu zweit": a finished game opens its next round by itself. The result stays for whoever has not seen it yet.
-- Only adds things: one column, one function, and new versions of three functions.
alter table zz.rounds add column seen uuid[] not null default '{}';
comment on column zz.rounds.seen is 'Who has seen the result of this finished round.';
-- What was finished before this step has been on both phones already.
update zz.rounds set seen = (select array_agg(m.user_id) from zz.members m) where done_at is not null;

-- The round of now. A finished one makes room for the next at once; a new week also brings one, except in the middle of a game.
create or replace function zz.round_now(p_game text) returns zz.rounds language plpgsql volatile security definer set search_path = '' as $$
declare r zz.rounds;
begin
  if not zz.is_game(p_game) then raise exception 'No such game.' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtext('zz.game.' || p_game));
  select * into r from zz.rounds x where x.game = p_game order by x.no desc limit 1;
  if r.no is null then return zz.new_round(p_game, 0); end if;
  if r.done_at is not null or (r.week < zz.week() and not exists (select 1 from zz.plays p where p.game = p_game and p.no = r.no and p.at > now() - interval '7 days')) then
    return zz.new_round(p_game, r.no); end if;
  return r;
end $$;
-- last: the latest finished round before this one, and whether I have seen its result.
create or replace function zz.round_json(r zz.rounds) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := zz.me();
begin
  return jsonb_build_object('no', r.no, 'done', r.done_at is not null,
    'last', (select jsonb_build_object('no', l.no, 'seen', me = any (l.seen)) from zz.rounds l where l.game = r.game and l.no < r.no and l.done_at is not null order by l.no desc limit 1),
    'cards', coalesce((select jsonb_agg(c.text order by c.at, c.id) from zz.cards c where c.game = r.game and c.no = r.no), '[]'::jsonb),
    'moves', case when zz.in_turns(r.game) then coalesce((select jsonb_agg(jsonb_build_object('mine', p.user_id = me, 'data', p.data) order by p.step) from zz.plays p where p.game = r.game and p.no = r.no), '[]'::jsonb) end,
    'steps', case when not zz.in_turns(r.game) then coalesce((select jsonb_agg(jsonb_build_object('step', s.step, 'mine', s.mine, 'theirs_in', s.theirs is not null,
        'theirs', case when s.mine is null then null when s.guessed then s.theirs else s.theirs - 'secret' end) order by s.step)
      from (select p.step, (jsonb_agg(p.data) filter (where p.user_id = me)) -> 0 as mine, (jsonb_agg(p.data) filter (where p.user_id <> me)) -> 0 as theirs,
          exists (select 1 from zz.plays g where g.game = r.game and g.no = r.no and g.user_id = me and g.step = p.step + 1) as guessed
        from zz.plays p where p.game = r.game and p.no = r.no group by p.step) s), '[]'::jsonb) end);
end $$;
-- Whoever makes the last move sees the result right away.
create or replace function zz.play(p_game text, p_no integer, p_step integer, p_data jsonb, p_last boolean) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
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
    update zz.rounds x set done_at = now(), seen = array[me] where x.game = p_game and x.no = p_no returning * into r; end if;
  if not quiet then perform zz.tell('play'); end if;
  return zz.round_json(r);
end $$;
-- The result of a finished round. Looking at it counts as seen.
create function zz.result(p_game text, p_no integer) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := zz.me(); r zz.rounds;
begin
  update zz.rounds x set seen = case when me = any (x.seen) then x.seen else x.seen || me end where x.game = p_game and x.no = p_no and x.done_at is not null returning * into r;
  if r.no is null then raise exception 'Not finished.' using errcode = 'ZZ001'; end if;
  return zz.round_json(r);
end $$;
create function public.zz_result(p_game text, p_no integer) returns jsonb language sql volatile security invoker set search_path = '' as $$ select zz.result(p_game, p_no) $$;
revoke all on function zz.result(text, integer), public.zz_result(text, integer) from public, anon, authenticated, service_role;
grant execute on function zz.result(text, integer), public.zz_result(text, integer) to authenticated;
