-- Sport history: each account's best basketball streak and field goal visit of each week, and disc golf round of each day.
-- Run once, after 20261219000002.
create table public.game_scores (
  game text not null check (game in ('basketball', 'fieldgoal', 'discgolf')),
  period date not null, -- the day for disc golf, the week's Monday for the others, in Nashville
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  score numeric(10, 2) not null,
  set_at timestamptz not null default now(),
  primary key (game, period, user_id)
);

alter table public.game_scores enable row level security;
revoke all on public.game_scores from anon, authenticated;

-- The best account of each day or week. Read it in the dashboard: select * from public.score_winners order by period desc;
create view public.score_winners as
  select distinct on (game, period) game, period, name, score, set_at from public.game_scores order by game, period, score desc, set_at;
revoke all on public.score_winners from anon, authenticated;

-- The relay calls this with the player's login token, so the account and the date come from the server.
create function public.log_score(game text, score numeric) returns void
language plpgsql security definer set search_path = '' as $$
declare
  shown text;
  today timestamp := now() at time zone 'America/Chicago';
begin
  select left(coalesce(nullif(btrim(u.raw_user_meta_data->>'name'), ''), 'Student'), 16) into shown from auth.users u
    where u.id = auth.uid() and u.email_confirmed_at is not null and (u.banned_until is null or u.banned_until < now());
  if not found then raise exception 'not signed in' using errcode = '42501'; end if;
  if log_score.score <= 0 or log_score.score > 1000000 then raise exception 'bad score'; end if;
  insert into public.game_scores as t (game, period, user_id, name, score)
    values (log_score.game, case when log_score.game = 'discgolf' then today::date else date_trunc('week', today)::date end, auth.uid(), shown, log_score.score)
    on conflict on constraint game_scores_pkey do update
    set score = excluded.score, name = excluded.name, set_at = now() where excluded.score > t.score;
end $$;
revoke all on function public.log_score(text, numeric) from public, anon;
grant execute on function public.log_score(text, numeric) to authenticated;
