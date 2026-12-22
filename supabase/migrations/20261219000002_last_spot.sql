-- Where a signed in player last stood, so the next visit starts there. Null until the first save.
alter table public.player_stats
  add column if not exists last_x real check (last_x between -20000 and 20000),
  add column if not exists last_y real check (last_y between -20000 and 20000),
  add column if not exists last_z real check (last_z between -20000 and 20000);
