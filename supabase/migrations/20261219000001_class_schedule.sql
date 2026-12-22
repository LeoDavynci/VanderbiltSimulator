-- One row per account: the classes behind My NPC (course, days, start, end, building) whether the NPC has been added to the world, and the building they live in (home). A real schedule shows where a person will be,
-- so only its owner can read or change it. Deleting the account deletes it.
create table if not exists public.class_schedule (
  user_id uuid primary key references auth.users (id) on delete cascade,
  slots jsonb not null default '[]' check (jsonb_typeof(slots) = 'array' and jsonb_array_length(slots) <= 30 and pg_column_size(slots) <= 20000),
  npc_on boolean not null default false,
  updated_at timestamptz not null default now()
);

-- Columns added after the first version of this file, so running it again on an existing table brings it up to date.
alter table public.class_schedule add column if not exists npc_on boolean not null default false;
alter table public.class_schedule add column if not exists home text check (home is null or length(home) <= 120);

alter table public.class_schedule enable row level security;
revoke all on public.class_schedule from anon, authenticated;
grant select, insert, update, delete on public.class_schedule to authenticated;

drop policy if exists "read own schedule" on public.class_schedule;
create policy "read own schedule" on public.class_schedule for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "add own schedule" on public.class_schedule;
create policy "add own schedule" on public.class_schedule for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "change own schedule" on public.class_schedule;
create policy "change own schedule" on public.class_schedule for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "delete own schedule" on public.class_schedule;
create policy "delete own schedule" on public.class_schedule for delete to authenticated using ((select auth.uid()) = user_id);
