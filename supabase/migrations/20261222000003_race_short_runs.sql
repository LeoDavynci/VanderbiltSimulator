-- Short runs count: a bike run between close rings takes under 20 seconds. Run once, after 20261222000002.
create or replace function public.log_race(route text, sec numeric) returns void
language plpgsql security definer set search_path = '' as $$
declare
  shown text;
begin
  select left(coalesce(nullif(btrim(u.raw_user_meta_data->>'name'), ''), 'Student'), 16) into shown from auth.users u
    where u.id = auth.uid() and u.email_confirmed_at is not null and (u.banned_until is null or u.banned_until < now());
  if not found then raise exception 'not signed in' using errcode = '42501'; end if;
  if log_race.sec < 3 or log_race.sec > 3600 or length(log_race.route) > 90 then raise exception 'bad time'; end if;
  insert into public.race_times as t (day, route, user_id, name, sec)
    values ((now() at time zone 'America/Chicago')::date, log_race.route, auth.uid(), shown, log_race.sec)
    on conflict on constraint race_times_pkey do update
    set sec = excluded.sec, name = excluded.name, set_at = now() where excluded.sec < t.sec;
end $$;
