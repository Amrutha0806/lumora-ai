-- Opt-in push subscriptions and bounded attempt ledger. No browser table/RPC grants.
create table public.lumora_push_devices (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  origin text not null check (origin ~ '^https://[a-z0-9.-]+$' and length(origin) <= 255),
  endpoint text not null unique check (length(endpoint) <= 2048 and endpoint ~ '^https://(fcm\.googleapis\.com/(fcm/send|wp)/|updates\.push\.services\.mozilla\.com/wpush/v[12]/|web\.push\.apple\.com/)[A-Za-z0-9_~./%-]+$'),
  p256dh text not null check (p256dh ~ '^B[A-Za-z0-9_-]{86}$'),
  auth text not null check (auth ~ '^[A-Za-z0-9_-]{22}$'),
  time_zone text not null check (length(time_zone) <= 80),
  remind_at time without time zone not null,
  expires_at timestamptz not null,
  updated_at timestamptz not null default now(),
  not_before timestamptz not null default now(),
  last_day date,
  last_reserved_at timestamptz
);
create index lumora_push_devices_owner on public.lumora_push_devices(user_id);
create index lumora_push_devices_expiry on public.lumora_push_devices(expires_at);
alter table public.lumora_push_devices enable row level security;
revoke all on public.lumora_push_devices from public, anon, authenticated;
grant select, insert, update, delete on public.lumora_push_devices to service_role;

create table public.lumora_push_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  device_id uuid not null,
  attempted_at timestamptz not null
);
create index lumora_push_attempts_time on public.lumora_push_attempts(attempted_at);
create index lumora_push_attempts_owner on public.lumora_push_attempts(user_id, attempted_at);
alter table public.lumora_push_attempts enable row level security;
revoke all on public.lumora_push_attempts from public, anon, authenticated;
grant select, insert, delete on public.lumora_push_attempts to service_role;

-- Only the authenticated Edge handler may supply the verified owner UUID.
create function public.lumora_register_push(
  p_user uuid, p_device uuid, p_origin text, p_endpoint text, p_p256dh text,
  p_auth text, p_zone text, p_time text, p_suppress boolean
) returns boolean language plpgsql security invoker set search_path = '' as $$
declare
  existing public.lumora_push_devices%rowtype;
  v_now timestamptz := clock_timestamp();
begin
  if p_user is null or p_device is null or p_suppress is null or
    p_origin is null or p_endpoint is null or p_p256dh is null or p_auth is null or
    p_zone is null or p_time is null or
    p_time !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' or length(p_zone) > 80 or
    not exists (select 1 from pg_catalog.pg_timezone_names where name = p_zone)
  then return false; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('lumora-push-v1'));
  delete from public.lumora_push_devices where expires_at <= v_now;
  select * into existing from public.lumora_push_devices where id = p_device;
  if found then
    if existing.user_id <> p_user or existing.endpoint <> p_endpoint or existing.origin <> p_origin then return false; end if;
    update public.lumora_push_devices
      set p256dh = p_p256dh, auth = p_auth, time_zone = p_zone, remind_at = p_time::time,
          updated_at = v_now, expires_at = v_now + interval '30 days',
          not_before = greatest(not_before, case when p_suppress then v_now + interval '18 hours' else v_now end)
      where id = p_device;
    return true;
  end if;
  if exists (select 1 from public.lumora_push_devices where endpoint = p_endpoint) or
     (select count(*) from public.lumora_push_devices) >= 20 or
     (select count(*) from public.lumora_push_devices where user_id = p_user) >= 3
  then return false; end if;
  insert into public.lumora_push_devices(id,user_id,origin,endpoint,p256dh,auth,time_zone,remind_at,expires_at,updated_at,not_before)
  values(p_device,p_user,p_origin,p_endpoint,p_p256dh,p_auth,p_zone,p_time::time,
         v_now + interval '30 days',v_now,case when p_suppress then v_now + interval '18 hours' else v_now end);
  return true;
exception when check_violation or unique_violation or foreign_key_violation then return false;
end $$;

-- Atomically claim an at-most-once attempt before any network call.
-- Global 30 attempts / rolling 24h, 3 attempts / account / rolling 24h, at most 8 per tick.
-- No retry: a failed or interrupted send must not cause repeated notifications.
create function public.lumora_reserve_push(p_origin text,p_users uuid[])
returns setof public.lumora_push_devices
language plpgsql security invoker set search_path = '' as $$
declare
  d public.lumora_push_devices%rowtype;
  v_now timestamptz := clock_timestamp();
  global_count bigint;
  user_count bigint;
  batch_count integer := 0;
begin
  if p_origin is null or p_users is null or cardinality(p_users) not between 1 and 20 then return; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('lumora-push-v1'));
  delete from public.lumora_push_attempts where attempted_at < v_now - interval '48 hours';
  delete from public.lumora_push_devices where expires_at <= v_now;
  select count(*) into global_count from public.lumora_push_attempts where attempted_at > v_now - interval '24 hours';
  for d in
    select s.* from public.lumora_push_devices s
      where s.origin = p_origin and s.user_id = any(p_users)
      and s.expires_at > v_now and s.not_before <= v_now
      and (s.last_reserved_at is null or s.last_reserved_at <= v_now - interval '18 hours')
      and s.last_day is distinct from (v_now at time zone s.time_zone)::date
      and (v_now at time zone s.time_zone)::time >= s.remind_at
      and (v_now at time zone s.time_zone) - ((v_now at time zone s.time_zone)::date + s.remind_at) < interval '30 minutes'
      order by s.updated_at asc
  loop
    exit when global_count >= 30 or batch_count >= 8;
    select count(*) into user_count from public.lumora_push_attempts
      where user_id = d.user_id and attempted_at > v_now - interval '24 hours';
    if user_count >= 3 then continue; end if;
    update public.lumora_push_devices set last_day = (v_now at time zone d.time_zone)::date, last_reserved_at = v_now
      where id = d.id returning * into d;
    insert into public.lumora_push_attempts(user_id,device_id,attempted_at) values(d.user_id,d.id,v_now);
    global_count := global_count + 1;
    batch_count := batch_count + 1;
    return next d;
  end loop;
end $$;

revoke all on function public.lumora_register_push(uuid,uuid,text,text,text,text,text,text,boolean) from public,anon,authenticated;
revoke all on function public.lumora_reserve_push(text,uuid[]) from public,anon,authenticated;
grant execute on function public.lumora_register_push(uuid,uuid,text,text,text,text,text,text,boolean) to service_role;
grant execute on function public.lumora_reserve_push(text,uuid[]) to service_role;
