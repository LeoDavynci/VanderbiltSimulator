-- A daily limit on suggestions from everyone together. The five per email in 20261219000000 does not stop a script that makes up emails.
-- Run once, after 20261222000000.
create index suggestions_sent on public.suggestions (sent_at);

create or replace function public.add_suggestion(email text, building text, message text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  clean_email text := lower(btrim(email));
begin
  if clean_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(clean_email) > 254 then raise exception 'bad email'; end if;
  if char_length(btrim(message)) not between 1 and 1000 then raise exception 'bad message'; end if;
  if (select count(*) from public.suggestions s where s.email = clean_email and s.sent_at > now() - interval '1 day') >= 5
    or (select count(*) from public.suggestions s where s.sent_at > now() - interval '1 day') >= 200 then
    raise exception 'too many suggestions';
  end if;
  insert into public.suggestions (email, building, message)
    values (clean_email, left(nullif(btrim(building), ''), 80), btrim(message));
end $$;
