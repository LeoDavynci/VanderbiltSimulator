-- Suggestions from the title screen: an email, an optional building and an idea or request. Run once, after 20261217000004.
-- Nobody can read or change the table from the game. Only the dashboard sees it.
create table public.suggestions (
  id bigint generated always as identity primary key,
  sent_at timestamptz not null default now(),
  email text not null check (char_length(email) <= 254),
  building text check (char_length(building) <= 80),
  message text not null check (char_length(message) between 1 and 1000)
);
create index suggestions_email on public.suggestions (email, sent_at);

alter table public.suggestions enable row level security;
revoke all on public.suggestions from anon, authenticated;

-- The one way in, open to guests. Five a day per email stops one person flooding the table.
create function public.add_suggestion(email text, building text, message text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  clean_email text := lower(btrim(email));
begin
  if clean_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(clean_email) > 254 then raise exception 'bad email'; end if;
  if char_length(btrim(message)) not between 1 and 1000 then raise exception 'bad message'; end if;
  if (select count(*) from public.suggestions s where s.email = clean_email and s.sent_at > now() - interval '1 day') >= 5 then
    raise exception 'too many suggestions';
  end if;
  insert into public.suggestions (email, building, message)
    values (clean_email, left(nullif(btrim(building), ''), 80), btrim(message));
end $$;
revoke all on function public.add_suggestion(text, text, text) from public;
grant execute on function public.add_suggestion(text, text, text) to anon, authenticated;
