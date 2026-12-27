-- Add bounded, revision-aware backups to the existing owner-scoped profile table.
-- No existing rows or user accounts are deleted. Invalid legacy oversize rows
-- cause the migration to fail rather than being discarded.
alter table public.lumora_profiles
  add column revision integer not null default 1 check (revision >= 1),
  add constraint lumora_profiles_size_limit check (octet_length(preferences::text) <= 524288);

-- Only server-side defaults and the trigger control revision and timestamp.
revoke insert, update on public.lumora_profiles from authenticated;
grant insert (user_id, preferences), update (preferences) on public.lumora_profiles to authenticated;

create function public.lumora_profile_revision()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.revision := old.revision + 1;
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function public.lumora_profile_revision() from public, anon, authenticated;
create trigger lumora_profile_before_update
  before update on public.lumora_profiles
  for each row execute function public.lumora_profile_revision();
