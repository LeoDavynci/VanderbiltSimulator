-- When each visit started and ended, for the dashboard's join and leave log. Server role only.
-- Reads the rows ops_beat already keeps (deleted after 30 days). left is null while still playing.
create function public.ops_sessions(period int, place text) returns jsonb
language sql stable security definer set search_path='' as $$
 with recent as (
  select s.id,s.account,s.started,case when s.closed or s.seen<now()-interval '60 seconds' then s.seen end ended
  from operations.sessions s
  where s.seen>=((now() at time zone 'America/Chicago')::date-(period-1))::timestamp at time zone 'America/Chicago'
   and (place='' or exists(select 1 from operations.activity a where a.session_id=s.id and a.room=place))
  order by s.seen desc limit 100
 )
 select coalesce(jsonb_agg(jsonb_build_object(
  'sid',left(r.id::text,4),
  'name',case when r.account is null then 'Guest' else coalesce(nullif(u.raw_user_meta_data->>'name',''),'Student') end,
  'guest',r.account is null,'joined',r.started,'left',r.ended)),'[]')
 from recent r left join auth.users u on u.id=r.account
$$;
revoke all on function public.ops_sessions(int,text) from public,anon,authenticated;
grant execute on function public.ops_sessions(int,text) to service_role;
