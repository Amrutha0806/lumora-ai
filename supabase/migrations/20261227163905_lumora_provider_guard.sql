-- Server-only ledger and short-lived trusted evidence. No anonymous/authenticated grants.
create table public.lumora_provider_usage (
  id uuid primary key default gen_random_uuid(),
  provider text not null check (provider in ('gnews','gemini')),
  actor uuid not null,
  call_count smallint not null check (call_count between 1 and 4),
  reserved_at timestamptz not null default now()
);
create index lumora_provider_usage_time on public.lumora_provider_usage(provider, reserved_at desc);
alter table public.lumora_provider_usage enable row level security;
revoke all on public.lumora_provider_usage from public, anon, authenticated;
grant select, insert, delete on public.lumora_provider_usage to service_role;

create table public.lumora_provider_feeds (
  cache_key text primary key check (cache_key ~ '^[a-f0-9]{64}$'),
  articles jsonb not null check (
    jsonb_typeof(articles) = 'array' and jsonb_array_length(articles) <= 40
    and octet_length(articles::text) <= 131072
  ),
  fetched_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '24 hours')
);
create index lumora_provider_feeds_expiration on public.lumora_provider_feeds(expires_at);
alter table public.lumora_provider_feeds enable row level security;
revoke all on public.lumora_provider_feeds from public, anon, authenticated;
grant select, insert, update, delete on public.lumora_provider_feeds to service_role;

-- The transaction lock serializes every reservation for a provider across instances.
-- Provider day boundaries match GNews UTC and Gemini America/Los_Angeles.
-- A rolling minute window avoids a double burst around minute boundaries.
create function public.lumora_reserve_provider_calls(
  p_provider text, p_actor uuid, p_count integer,
  p_daily integer, p_user integer, p_minute integer
)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_now timestamptz;
  v_start timestamptz;
  v_global bigint;
  v_personal bigint;
  v_recent bigint;
begin
  if p_actor is null or p_provider is null or p_count is null or p_daily is null or p_user is null or p_minute is null then return false; end if;
  if p_provider = 'gnews' then
    if p_count not between 1 and 4 or p_daily not between 1 and 60 or p_user not between 1 and 24 or p_minute not between 1 and 12 then return false; end if;
  elsif p_provider = 'gemini' then
    if p_count <> 1 or p_daily not between 1 and 20 or p_user not between 1 and 10 or p_minute not between 1 and 3 then return false; end if;
  else return false;
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('lumora-provider-v1'), pg_catalog.hashtext(p_provider));
  v_now := clock_timestamp();
  v_start := date_trunc('day', v_now, case when p_provider='gnews' then 'UTC' else 'America/Los_Angeles' end);
  delete from public.lumora_provider_usage where provider = p_provider and reserved_at < v_now - interval '48 hours';
  select coalesce(sum(call_count) filter (where reserved_at >= v_start),0),
         coalesce(sum(call_count) filter (where reserved_at >= v_start and actor = p_actor),0),
         coalesce(sum(call_count) filter (where reserved_at > v_now - interval '60 seconds'),0)
    into v_global, v_personal, v_recent
    from public.lumora_provider_usage where provider = p_provider and reserved_at >= least(v_start, v_now - interval '60 seconds');
  if v_global + p_count > p_daily or v_personal + p_count > p_user or v_recent + p_count > p_minute then return false; end if;
  insert into public.lumora_provider_usage(provider,actor,call_count,reserved_at) values(p_provider,p_actor,p_count,v_now);
  return true;
end;
$$;
revoke all on function public.lumora_reserve_provider_calls(text,uuid,integer,integer,integer,integer) from public, anon, authenticated;
grant execute on function public.lumora_reserve_provider_calls(text,uuid,integer,integer,integer,integer) to service_role;

-- Retrieve only article IDs already seen in a nonexpired server-fetched feed.
-- No database endpoint accepts evidence from normal authenticated users.
create function public.lumora_lookup_evidence(p_ids text[])
returns setof jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select distinct on (a.value->>'id') a.value
  from public.lumora_provider_feeds f
    cross join lateral pg_catalog.jsonb_array_elements(f.articles) a(value)
  where cardinality(p_ids) between 1 and 8
    and f.expires_at > now() and a.value->>'id' = any(p_ids)
  order by a.value->>'id', f.fetched_at desc;
$$;
revoke all on function public.lumora_lookup_evidence(text[]) from public, anon, authenticated;
grant execute on function public.lumora_lookup_evidence(text[]) to service_role;
