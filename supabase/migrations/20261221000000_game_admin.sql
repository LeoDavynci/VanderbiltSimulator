-- No grants to players. All reads and writes go through the authenticated Worker.
create schema if not exists operations;
revoke all on schema operations from public, anon, authenticated;
create table operations.sessions (
 id uuid primary key, account uuid references auth.users on delete cascade,
 started timestamptz not null, seen timestamptz not null, seq integer not null, closed boolean not null
);
create table operations.activity (
 session_id uuid references operations.sessions on delete cascade, room text not null,
 span tstzrange not null, state text not null check (state in ('active','idle','paused'))
);
create index activity_span on operations.activity using gist(span);
create index activity_session on operations.activity(session_id);
create table operations.history(account uuid primary key references auth.users on delete cascade, first_play timestamptz, last_play timestamptz);
create table operations.days(account uuid references auth.users on delete cascade, day date, primary key(account,day));
create table operations.metrics(day date, label text, n bigint not null default 0, primary key(day,label));
create table operations.peaks(hour_at timestamptz, room text, players integer,primary key(hour_at,room));
create table operations.audit(id uuid primary key,actor uuid, action text, target text, reason text, status text, created_at timestamptz default now());
create table operations.restrictions(account uuid primary key references auth.users on delete cascade, muted timestamptz, banned timestamptz);
create table operations.cohorts(day date primary key, size integer, d1 integer,d7 integer);

-- Guest keys are independent of accounts, session IDs, rooms and gameplay events.
create table operations.guest_history(browser_hash bytea primary key, first_day date not null);
create table operations.guest_days(browser_hash bytea, day date, primary key(browser_hash,day));
create index guest_days_date on operations.guest_days(day);

-- Session-relative spans in milliseconds. Only the relay supplies the verified account.
create function public.ops_beat(sid uuid, who uuid, place text, seq_no int, spans jsonb, finished boolean, browser uuid default null)
returns boolean language plpgsql set search_path='' as $$
declare
 guest_key bytea; first_date date; last_date date;
 t timestamptz:=clock_timestamp(); s operations.sessions; a jsonb; l timestamptz; h timestamptz;
begin
 insert into operations.sessions values(sid,who,t,t,-1,false) on conflict do nothing;
 select * into s from operations.sessions where id=sid for update;
 if s.account is distinct from who or s.closed or s.seq>=seq_no or t-s.seen>interval '60 seconds' then return false; end if;
 for a in select value from jsonb_array_elements(spans) loop
   l:=greatest(s.seen,s.started+(a->>0)::bigint*interval '1 millisecond');
   h:=least(t,s.started+(a->>1)::bigint*interval '1 millisecond');
   if h<=l then continue; end if;
   insert into operations.activity values(sid,place,tstzrange(l,h,'[)'),a->>2);
   if who is not null and a->>2='active' then
    insert into operations.history as x values(who,l,h) on conflict(account) do update
      set first_play=least(x.first_play,l),last_play=greatest(x.last_play,h);
    insert into operations.days values(who,(l at time zone 'America/Chicago')::date),
     (who,((h-interval '1 microsecond') at time zone 'America/Chicago')::date) on conflict do nothing;
   elsif who is null and browser is not null and a->>2='active' then
    guest_key:=sha256(uuid_send(browser));
    first_date:=(l at time zone 'America/Chicago')::date;
    last_date:=((h-interval '1 microsecond') at time zone 'America/Chicago')::date;
    insert into operations.guest_history as g values(guest_key,first_date)
      on conflict(browser_hash) do update set first_day=excluded.first_day where g.first_day>excluded.first_day;
    insert into operations.guest_days values(guest_key,first_date),(guest_key,last_date) on conflict do nothing;
   end if;
   s.seen:=h;
 end loop;
 update operations.sessions set seen=t,seq=seq_no,closed=finished where id=sid;
 return true;
end $$;

-- Metrics arrive separately, without any account, connection, room or position key.
create function public.ops_metrics(samples jsonb)
returns void language sql set search_path='' as $$
 insert into operations.metrics as m
 select (now() at time zone 'America/Chicago')::date,key,least(100,greatest(0,value::int))
 from jsonb_each_text(samples) on conflict(day,label) do update set n=m.n+excluded.n;
$$;
create function public.ops_peak(place text,n int) returns void language sql set search_path='' as $$
 insert into operations.peaks as p values(date_trunc('hour',now()),place,n)
 on conflict(hour_at,room) do update set players=greatest(p.players,excluded.players);
$$;
create function public.ops_limits(who uuid) returns jsonb language sql set search_path='' as $$
 select jsonb_build_object('banned',coalesce((select banned>now() from operations.restrictions where account=who),false),
 'muted',coalesce((select muted>now() from operations.restrictions where account=who),false))
$$;
create function public.ops_begin(cmd jsonb, operator_id uuid) returns boolean language plpgsql set search_path='' as $$
declare
 op text:=cmd->>'action'; dest text:=cmd->>'target'; until_at timestamptz:=now()+(cmd->>'minutes')::int*interval '1 minute';
begin
 insert into operations.audit(id,actor,action,target,reason,status)
 values((cmd->>'id')::uuid,operator_id,op,dest,cmd->>'reason','pending') on conflict do nothing;
 if not found then return false; end if;
 if dest not like 'guest:%' and op in ('Ban','Unban','Mute','Unmute') then
  insert into operations.restrictions(account) values(dest::uuid) on conflict do nothing;
  if op in ('Ban','Unban') then
   update operations.restrictions set banned=case when op='Ban' then until_at end where account=dest::uuid;
  else
   update operations.restrictions set muted=case when op='Mute' then until_at end where account=dest::uuid;
  end if;
 end if;
 return true;
end $$;
create function public.ops_finish(request_id uuid, outcome text) returns void language sql set search_path='' as $$
 update operations.audit set status=outcome where id=request_id and status='pending'
$$;
create function operations.seconds(spans tstzmultirange) returns int language sql immutable set search_path='' as $$
 select coalesce(sum(extract(epoch from upper(r)-lower(r))),0)::int from unnest(spans) r
$$;
create function operations.returns(today date) returns table(day date,size int,d1 int,d7 int) language sql set search_path='' as $$
 with people as (select account,(first_play at time zone 'America/Chicago')::date d from operations.history)
 select d,count(*)::int,case when d+1<today then count(one.account)::int end,
 case when d+7<today then count(seven.account)::int end from people p
 left join operations.days one on one.account=p.account and one.day=d+1
 left join operations.days seven on seven.account=p.account and seven.day=d+7
 where d between today-89 and today group by d
$$;
create function public.ops_cleanup() returns void language plpgsql set search_path='' as $$
declare today date:=(now() at time zone 'America/Chicago')::date;
begin
 insert into operations.cohorts select * from operations.returns(today) where day<=today-8 on conflict do nothing;
 delete from operations.sessions where seen < now()-interval '30 days';
 delete from operations.days where day<today-89;
 delete from operations.guest_days where day<today-89;
 delete from operations.peaks where hour_at<now()-interval '12 months';
 delete from operations.metrics where day<today-365;
 delete from operations.cohorts where day<today-365;
 update operations.audit set status='timed out' where created_at<now()-interval '1 minute' and status='pending';
 delete from operations.audit where created_at<now()-interval '90 days';
end $$;
-- Count active identities once per Nashville calendar window, including today.
-- No account or browser identifiers leave the database through this RPC.
create function public.ops_audience() returns jsonb language sql stable set search_path='' as $$
with calendar as (
 select (now() at time zone 'America/Chicago')::date today
), windows as (
 select n,today-(n-1) since from calendar cross join (values(1),(7),(30)) w(n)
), identities as (
 select false guest,(h.first_play at time zone 'America/Chicago')::date first_day,max(d.day) last_day
 from operations.history h left join operations.days d using(account) group by h.account
 union all
 select true,g.first_day,max(d.day) from operations.guest_history g
 left join operations.guest_days d using(browser_hash) group by g.browser_hash
), counts as (
 select n,count(*) filter(where guest) guests,count(*) filter(where not guest) accounts,
  count(*) filter(where guest and first_day>=since) new_guests,
  count(*) filter(where guest and first_day<since) returning_guests,
  count(*) filter(where first_day>=since) fresh,count(*) filter(where first_day<since) returning_count
 from windows join identities on last_day>=since group by n
), sessions as (
 select s.id,s.account is null guest,s.closed or s.seen<now()-interval '60 seconds' done,
  range_agg(a.span) active
 from operations.sessions s join operations.activity a on s.id=a.session_id
 where a.state='active' group by s.id
), clipped as (
 select w.n,s.guest,s.done,operations.seconds(s.active * tstzmultirange(w.period)) seconds
 from (select n,tstzrange(since::timestamp at time zone 'America/Chicago',now(),'[)') period from windows) w
 join sessions s on s.active && w.period
), totals as (
 select n,round(avg(seconds) filter(where done)) mean,
  count(*) filter(where guest) guest_sessions,
  sum(seconds) filter(where guest) guest_seconds,
  round(avg(seconds) filter(where guest and done)) guest_average
 from clipped group by n
)
select jsonb_build_object(
 'accounts',(select count(*) from operations.history),
 'guests',(select count(*) from operations.guest_history),
 'windows',jsonb_agg(jsonb_build_object('days',w.n,'accounts',coalesce(c.accounts,0),
 'guests',coalesce(c.guests,0),'fresh',coalesce(c.fresh,0),'returning',coalesce(c.returning_count,0),
 'average',a.mean,
 'guestStats',jsonb_build_object('fresh',coalesce(c.new_guests,0),'returning',coalesce(c.returning_guests,0),
 'sessions',coalesce(a.guest_sessions,0),'seconds',coalesce(a.guest_seconds,0),'average',a.guest_average)
 ) order by w.n))
from windows w left join counts c using(n) left join totals a using(n)
$$;

create function public.ops_report(access_level text, period int, place text) returns jsonb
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
 case when access_level='Owner' then u.email end email,u.last_sign_in_at login,st.updated_at saved,h.last_play last,
 coalesce(st.time_played_sec,0) lifetime,coalesce(x.active,0) active,coalesce(x.sessions,0) sessions,
 coalesce(x.idle,0) idle,coalesce(x.paused,0) paused,coalesce(cardinality(st.discovered),0) discoveries,
 coalesce(st.webs_swung,0) webs,case when r.muted>now() then r.muted end muted,case when r.banned>now() then r.banned end banned
 from auth.users u left join operations.history h on h.account=u.id
 left join public.player_stats st on st.user_id=u.id left join sums x on x.account=u.id
 left join operations.restrictions r on r.account=u.id where access_level in ('Owner','Moderator','Developer')
), metrics as (
 select label,sum(n) n from operations.metrics,windowed where day>=since and n>=5 and label not like 'FPS:%' group by label
), peaks as (
 select date_trunc(case when period=1 then 'hour' else 'day' end,hour_at at time zone 'America/Chicago') d, max(players) n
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
 'trend',coalesce((select jsonb_agg(jsonb_build_array(to_char(d,case when period=1 then 'FMHH12 AM' else 'Mon DD' end),n) order by d) from peaks),'[]'),
 'visits',coalesce((select jsonb_agg(jsonb_build_array(substr(label,9),n) order by n desc) from metrics where label like 'Visit · %'),'[]'),
 'usage',coalesce((select jsonb_agg(jsonb_build_array(label,n) order by n desc) from metrics where label not like 'Visit · %'),'[]') ||
 coalesce((select jsonb_build_array(jsonb_build_array('Median FPS',min(v))) from fps where cumul*2>=total and total>=5 having count(*)>0),'[]'),
 'cohorts',coalesce((select jsonb_agg(jsonb_build_object('date',day,'size',size,'d1',d1,'d7',d7) order by day desc)
 from (select * from operations.returns(today) union all select * from operations.cohorts where day<today-89) z),'[]'),
 'chat',coalesce((select jsonb_agg(to_jsonb(c)) from (select user_id,name,sent_at,message from public.chat_log
 where access_level in ('Owner','Moderator') order by sent_at desc limit 100)c),'[]'),
 'audit',coalesce((select jsonb_agg(to_jsonb(a)) from (select id,actor,action,target,created_at,
 case when status='pending' and created_at<now()-interval '1 minute' then 'timed out' else status end status,
 case when access_level='Owner' then reason end reason from operations.audit where access_level in ('Owner','Developer')
 order by created_at desc limit 100)a),'[]')
) from windowed
$$;

-- Restrict the API to the server role. The browser has no grants on operations.
grant usage on schema operations to service_role;
grant select,insert,update,delete on all tables in schema operations to service_role;
do $$
declare f regprocedure;
begin
 foreach f in array array['public.ops_beat(uuid,uuid,text,int,jsonb,boolean,uuid)'::regprocedure,
 'public.ops_peak(text,int)'::regprocedure,'public.ops_metrics(jsonb)'::regprocedure,
 'public.ops_limits(uuid)'::regprocedure,'public.ops_begin(jsonb,uuid)'::regprocedure,
 'public.ops_finish(uuid,text)'::regprocedure,'public.ops_report(text,int,text)'::regprocedure,
 'public.ops_audience()'::regprocedure,'public.ops_cleanup()'::regprocedure] loop
  execute format('revoke all on function %s from public,anon,authenticated',f);
  execute format('grant execute on function %s to service_role',f);
 end loop;
 if exists(select 1 from pg_extension where extname='pg_cron') then
  perform cron.schedule('game-admin-cleanup','33 * * * *','select public.ops_cleanup()');
 end if;
end $$;
