-- 使用數據：自己存、不用第三方分析服務（使用者多是未成年人，資料不出 Supabase）
-- 只記「哪個畫面、做了什麼」，不記作答內容、不記裝置識別碼。

create table if not exists public.app_events (
  id       bigint generated always as identity primary key,
  user_id  uuid not null references auth.users (id) on delete cascade,
  name     text not null check (name ~ '^[a-z][a-z0-9_]{1,39}$'),
  screen   text check (char_length(screen) <= 60),
  props    jsonb not null default '{}'::jsonb check (pg_column_size(props) <= 1024),
  platform text check (platform in ('ios', 'android', 'web')),
  app_ver  text check (char_length(app_ver) <= 20),
  at       timestamptz not null default now(),
  day      date not null default public.app_today()
);
create index if not exists app_events_user_day_idx on public.app_events (user_id, day);
create index if not exists app_events_name_day_idx on public.app_events (name, day);

alter table public.app_events enable row level security;
-- 沒有任何 policy：學生端只能透過 log_events 寫入，讀取只開放給後台函式

-- 一次送一批（App 端會累積幾筆再送），每人每天最多 500 筆，避免被灌爆
create or replace function public.log_events(p_events jsonb, p_platform text default null, p_app_ver text default null)
returns void language plpgsql security definer set search_path = public as $$
declare v_today int; v_room int;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if jsonb_typeof(p_events) <> 'array' then return; end if;
  select count(*) into v_today from public.app_events where user_id = auth.uid() and day = public.app_today();
  v_room := greatest(500 - v_today, 0);
  if v_room = 0 then return; end if;
  insert into public.app_events (user_id, name, screen, props, platform, app_ver)
  select auth.uid(), e->>'name', left(e->>'screen', 60),
         case when jsonb_typeof(e->'props') = 'object' then e->'props' else '{}'::jsonb end,
         case when p_platform in ('ios', 'android', 'web') then p_platform end, left(p_app_ver, 20)
  from jsonb_array_elements(p_events) with ordinality as t(e, n)
  where n <= least(v_room, 50)
    and coalesce(e->>'name', '') ~ '^[a-z][a-z0-9_]{1,39}$'
    and pg_column_size(coalesce(e->'props', '{}'::jsonb)) <= 1024;
end $$;

-- 後台：新手漏斗（最近 N 天註冊的學生，各走到哪一步）
create or replace function public.admin_funnel(p_days int default 30)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v jsonb;
begin
  perform public.assert_admin();
  with s as (
    select p.id, p.created_at, (p.created_at at time zone 'Asia/Taipei')::date as d0
    from public.profiles p
    where p.role = 'student' and p.created_at >= now() - make_interval(days => greatest(p_days, 1))
  )
  select jsonb_build_object(
    'signed_up',     (select count(*) from s),
    'onboarded',     (select count(*) from s join public.profiles p using (id) where p.grade is not null),
    'first_answer',  (select count(*) from s where exists (select 1 from public.attempts a where a.user_id = s.id)),
    'answered_10',   (select count(*) from s where (select count(*) from public.attempts a where a.user_id = s.id) >= 10),
    'tutor_used',    (select count(*) from s where exists (select 1 from public.tutor_sessions t where t.user_id = s.id)),
    'paywall_seen',  (select count(*) from s where exists (select 1 from public.app_events e where e.user_id = s.id and e.screen = '/paywall')),
    -- 隔天回來：註冊隔天有打開 App；第 7 天：第 7 天（±1）有打開
    'd1_eligible',   (select count(*) from s where s.d0 <= public.app_today() - 1),
    'd1_back',       (select count(*) from s where s.d0 <= public.app_today() - 1 and exists (
                        select 1 from public.app_events e where e.user_id = s.id and e.day = s.d0 + 1)),
    'd7_eligible',   (select count(*) from s where s.d0 <= public.app_today() - 8),
    'd7_back',       (select count(*) from s where s.d0 <= public.app_today() - 8 and exists (
                        select 1 from public.app_events e where e.user_id = s.id and e.day between s.d0 + 6 and s.d0 + 8))
  ) into v;
  return v;
end $$;

-- 後台：最近 N 天最常是「最後一個畫面」的地方（使用者在哪裡離開）
create or replace function public.admin_exit_screens(p_days int default 7)
returns table (screen text, sessions bigint) language plpgsql stable security definer set search_path = public as $$
begin
  perform public.assert_admin();
  return query
    with last_per_day as (
      select distinct on (e.user_id, e.day) e.screen
      from public.app_events e
      where e.name = 'screen' and e.day >= public.app_today() - greatest(p_days, 1)
      order by e.user_id, e.day, e.at desc
    )
    select l.screen, count(*) from last_per_day l group by l.screen order by 2 desc limit 15;
end $$;

-- 事件只保留 400 天
create or replace function public.prune_app_events()
returns void language sql security definer set search_path = public as $$
  delete from public.app_events where at < now() - interval '400 days';
$$;

revoke execute on function public.log_events(jsonb, text, text), public.admin_funnel(int),
  public.admin_exit_screens(int), public.prune_app_events() from public, anon;
grant execute on function public.log_events(jsonb, text, text), public.admin_funnel(int),
  public.admin_exit_screens(int) to authenticated;
