-- Daily race history: each account's best time for each day's route. Run once, after 20261219000002.
create table public.race_times (
  day date not null,
  route text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  sec numeric(7, 2) not null,
  set_at timestamptz not null default now(),
  primary key (day, route, user_id)
);

alter table public.race_times enable row level security;
revoke all on public.race_times from anon, authenticated;

-- The fastest account of each day. Read it in the dashboard: select * from public.race_winners order by day desc;
create view public.race_winners as
  select distinct on (day) day, route, name, sec, set_at from public.race_times order by day, sec, set_at;
revoke all on public.race_winners from anon, authenticated;

-- The relay calls this with the runner's login token, so the account and the day come from the server.
create function public.log_race(route text, sec numeric) returns void
language plpgsql security definer set search_path = '' as $$
declare
  shown text;
begin
  select left(coalesce(nullif(btrim(u.raw_user_meta_data->>'name'), ''), 'Student'), 16) into shown from auth.users u
    where u.id = auth.uid() and u.email_confirmed_at is not null and (u.banned_until is null or u.banned_until < now());
  if not found then raise exception 'not signed in' using errcode = '42501'; end if;
  if log_race.sec < 20 or log_race.sec > 3600 or length(log_race.route) > 90 then raise exception 'bad time'; end if;
  insert into public.race_times as t (day, route, user_id, name, sec)
    values ((now() at time zone 'America/Chicago')::date, log_race.route, auth.uid(), shown, log_race.sec)
    on conflict on constraint race_times_pkey do update
    set sec = excluded.sec, name = excluded.name, set_at = now() where excluded.sec < t.sec;
end $$;
revoke all on function public.log_race(text, numeric) from public, anon;
grant execute on function public.log_race(text, numeric) to authenticated;
