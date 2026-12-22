-- Three speed runs a day: one winner for each, not one for the day. Run once, after 20261222000000.
create or replace view public.race_winners as
  select distinct on (day, route) day, route, name, sec, set_at from public.race_times order by day, route, sec, set_at;
