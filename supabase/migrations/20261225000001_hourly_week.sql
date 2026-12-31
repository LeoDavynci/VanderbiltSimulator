-- Keep the stored hourly peaks through seven days. Group by absolute time
-- so the two 1 AM samples during the autumn clock change stay separate.
create or replace function public.ops_report(period int, place text) returns jsonb
language sql stable security definer set search_path='' as $$
with bounds as (
 select (now() at time zone 'America/Chicago')::date today
), windowed as (
 select today, today-(period-1) since, (today-(period-1))::timestamp at time zone 'America/Chicago' first_at from bounds
), pieces as (
 select s.id,s.account,s.closed or s.seen<now()-interval '60 seconds' done,a.state,
 a.span*tstzrange(first_at,now(),'[)') part
 from operations.activity a join operations.sessions s on s.id=a.session_id cross join windowed
 where (place='' or a.room=place) and a.span && tstzrange(first_at,now(),'[)')
), sums as (
 select account,operations.seconds(range_agg(part) filter(where state='active')) active,
 operations.seconds(coalesce(range_agg(part) filter(where state='idle'),'{}') -
   coalesce(range_agg(part) filter(where state='active'),'{}')) idle,
 operations.seconds(coalesce(range_agg(part) filter(where state='paused'),'{}') -
   coalesce(range_agg(part) filter(where state<>'paused'),'{}')) paused,
 count(distinct id) filter(where state='active') sessions
 from pieces where account is not null group by account
), roster as (
 select u.id,coalesce(nullif(u.raw_user_meta_data->>'name',''),'Student') name,
 u.email,u.last_sign_in_at login,st.updated_at saved,h.last_play last,
 coalesce(st.time_played_sec,0) lifetime,coalesce(x.active,0) active,coalesce(x.sessions,0) sessions,
 coalesce(x.idle,0) idle,coalesce(x.paused,0) paused,coalesce(cardinality(st.discovered),0) discoveries,
 coalesce(st.webs_swung,0) webs
 from auth.users u left join operations.history h on h.account=u.id
 left join public.player_stats st on st.user_id=u.id left join sums x on x.account=u.id
), metrics as (
 select label,sum(n) n from operations.metrics,windowed where day>=since and n>=5 and label not like 'FPS:%' group by label
), peaks as (
 select case when period in (1,7) then hour_at else date_trunc('day',hour_at,'America/Chicago') end d, max(players) n
 from operations.peaks,windowed where hour_at>=first_at and room=place group by 1
), fps as (
 select split_part(label,':',2)::int v,sum(sum(n)) over(order by split_part(label,':',2)::int) cumul,sum(sum(n)) over() total
 from operations.metrics,windowed where day>=since and label like 'FPS:%' group by 1
)
select jsonb_build_object(
 'audience',public.ops_audience(),
 'players',coalesce((select jsonb_agg(jsonb_strip_nulls(to_jsonb(roster))) from roster),'[]'),
 'totals',jsonb_build_object(
 'unique',(select count(*) from sums where active>0),
 'first',(select count(*) from sums x join operations.history h using(account) where active>0 and first_play>=first_at),
 'guestSessions',(select count(distinct id) from pieces where account is null and state='active'),
 'median',(select percentile_cont(.5) within group(order by duration) from
  (select operations.seconds(range_agg(part)) duration from pieces where done and state='active' group by id) q),
 'day',(select count(*) from operations.days where day=today),
 'week',(select count(distinct account) from operations.days where day>=today-6),
 'month',(select count(distinct account) from operations.days where day>=today-29)),
 'trend',coalesce((select jsonb_agg(jsonb_build_array(to_char(d at time zone 'America/Chicago',
   case period when 1 then 'FMHH12 AM' when 7 then 'Mon DD, FMHH12 AM' else 'Mon DD' end),n) order by d) from peaks),'[]'),
 'visits',coalesce((select jsonb_agg(jsonb_build_array(substr(label,9),n) order by n desc) from metrics where label like 'Visit · %'),'[]'),
 'usage',coalesce((select jsonb_agg(jsonb_build_array(label,n) order by n desc) from metrics where label not like 'Visit · %'),'[]') ||
 coalesce((select jsonb_build_array(jsonb_build_array('Median FPS',min(v))) from fps where cumul*2>=total and total>=5 having count(*)>0),'[]'),
 'cohorts',coalesce((select jsonb_agg(jsonb_build_object('date',day,'size',size,'d1',d1,'d7',d7) order by day desc)
 from (select * from operations.returns(today) union all select * from operations.cohorts where day<today-89) z),'[]')
) from windowed
$$;
