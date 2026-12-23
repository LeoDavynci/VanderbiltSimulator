-- The dashboard console: guest names for the join log, and chat. Server role only.
create table operations.tags(session_id uuid primary key references operations.sessions on delete cascade, tag text not null);
-- Signed-in chat is already in public.chat_log. Guest chat and new sports records (no tag) are kept here.
create table operations.lines(sent_at timestamptz not null default now(), tag text not null, body text not null);
alter table operations.tags enable row level security;
alter table operations.lines enable row level security;

create function public.ops_tag(sid uuid, who text) returns void
language sql security definer set search_path='' as $$
 insert into operations.tags select s.id,left(who,40) from operations.sessions s
 where s.id=sid and s.account is null on conflict do nothing;
$$;
create function public.ops_line(who text, said text) returns void
language sql security definer set search_path='' as $$
 delete from operations.lines where sent_at<now()-interval '30 days';
 insert into operations.lines(tag,body) values(left(who,40),left(said,140));
$$;
create function public.ops_chat(period int) returns jsonb
language sql stable security definer set search_path='' as $$
 with bound as (
  select ((now() at time zone 'America/Chicago')::date-(period-1))::timestamp at time zone 'America/Chicago' first_at
 ), lines as (
  select sent_at,name who,message said,false guest from public.chat_log,bound where sent_at>=first_at
  union all
  select sent_at,tag,body,true from operations.lines,bound where sent_at>=first_at
  order by sent_at desc limit 200
 )
 select coalesce(jsonb_agg(jsonb_build_object('at',sent_at,'name',who,'text',said,'guest',guest)),'[]') from lines
$$;
-- Guests show under their game name. Visits that lasted under a second are reconnect noise.
create or replace function public.ops_sessions(period int, place text) returns jsonb
language sql stable security definer set search_path='' as $$
 with recent as (
  select s.id,s.account,s.started,case when s.closed or s.seen<now()-interval '60 seconds' then s.seen end ended
  from operations.sessions s
  where s.seen>=((now() at time zone 'America/Chicago')::date-(period-1))::timestamp at time zone 'America/Chicago'
   and not (s.closed and s.seen-s.started<interval '1 second')
   and (place='' or exists(select 1 from operations.activity a where a.session_id=s.id and a.room=place))
  order by s.seen desc limit 100
 )
 select coalesce(jsonb_agg(jsonb_build_object(
  'sid',left(r.id::text,8),
  'name',case when r.account is null then coalesce(t.tag,'Guest') else coalesce(nullif(u.raw_user_meta_data->>'name',''),'Student') end,
  'guest',r.account is null,'joined',r.started,'left',r.ended)),'[]')
 from recent r left join auth.users u on u.id=r.account left join operations.tags t on t.session_id=r.id
$$;

do $$
declare f regprocedure;
begin
 foreach f in array array['public.ops_tag(uuid,text)'::regprocedure,
 'public.ops_line(text,text)'::regprocedure,'public.ops_chat(int)'::regprocedure] loop
  execute format('revoke all on function %s from public,anon,authenticated',f);
  execute format('grant execute on function %s to service_role',f);
 end loop;
end $$;
