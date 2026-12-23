-- Third step of "Zu zweit": many more moods, an own mood with a short note, and a look of the app for each of the two.
-- Only adds things. The look belongs to the one who chose it; the other one only gets the seal, because it is on the letters.
alter table zz.members drop constraint members_mood_check;
alter table zz.members add column mood_face text check (length(btrim(mood_face)) between 1 and 16);
alter table zz.members add column mood_note text check (length(btrim(mood_note)) between 1 and 60);
alter table zz.members add column style jsonb not null default '{}' check (jsonb_typeof(style) = 'object' and length(style::text) <= 2000);
alter table zz.members add constraint members_mood_check check (mood in (
  'happy', 'excited', 'party', 'silly', 'proud', 'moved', 'hopeful', 'energy',
  'calm', 'cosy', 'dreamy', 'tired', 'focus', 'hungry', 'bored', 'travel',
  'busy', 'sad', 'sick', 'worried', 'angry', 'lonely', 'nervous', 'empty',
  'love', 'miss', 'hug', 'kiss', 'flirty', 'call', 'cuddle', 'us', 'own'));
alter table zz.members add constraint members_mood_own check (mood is distinct from 'own' or (mood_face is not null and mood_note is not null));

create or replace function zz.save_me(p jsonb) returns void language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := zz.me();
begin
  if p ->> 'zone' is not null and not exists (select 1 from pg_catalog.pg_timezone_names z where z.name = p ->> 'zone') then raise exception 'Unknown time zone.' using errcode = '22023'; end if;
  update zz.members m set
    name = case when p ? 'name' then btrim(coalesce(p ->> 'name', '')) else m.name end,
    lang = coalesce(p ->> 'lang', m.lang),
    mood = case when p ? 'mood' then p ->> 'mood' else m.mood end,
    mood_at = case when p ? 'mood' then now() else m.mood_at end,
    mood_face = case when p ? 'mood' then case when p ->> 'mood' = 'own' then nullif(btrim(p ->> 'face'), '') end else m.mood_face end,
    mood_note = case when p ? 'mood' then case when p ->> 'mood' is not null then nullif(btrim(p ->> 'note'), '') end else m.mood_note end,
    style = case when p ? 'style' then coalesce(p -> 'style', '{}') else m.style end,
    place = case when p ? 'place' then p ->> 'place' else m.place end,
    lat = case when p ? 'lat' then (p ->> 'lat')::numeric else m.lat end,
    lon = case when p ? 'lon' then (p ->> 'lon')::numeric else m.lon end,
    zone = case when p ? 'zone' then p ->> 'zone' else m.zone end
  where m.user_id = me;
end $$;
create or replace function zz.home() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := zz.me(); o uuid := zz.other(); c zz.config; d date := zz.today(); start timestamptz;
begin
  select * into c from zz.config;
  start := d::timestamp at time zone c.zone;
  return jsonb_build_object('today', d, 'zone', c.zone, 'meet', c.meet, 'since', c.since,
    'me', (select to_jsonb(m) - 'user_id' - 'seat' || jsonb_build_object('id', m.user_id) from zz.members m where m.user_id = me),
    'partner', (select to_jsonb(m) - 'user_id' - 'seat' - 'style' || jsonb_build_object('seal', jsonb_build_object('wax', m.style -> 'wax', 'sign', m.style -> 'sign')) from zz.members m where m.user_id = o),
    'day', zz.entry(d),
    'letters_new', (select count(*) from zz.letters l where l.from_user = o and l.opened_at is null and (l.not_before is null or l.not_before <= d)),
    'thoughts', jsonb_build_object(
      'got', (select count(*) from zz.nudges n where n.from_user = o and n.at >= start),
      'sent', (select count(*) from zz.nudges n where n.from_user = me and n.at >= start),
      'got_at', (select max(n.at) from zz.nudges n where n.from_user = o)));
end $$;
