-- Lumora Phase 3B1. Apply once to the Lumora project, after checking for an existing table.
-- This table stores only explicit user-selected account backups, not chat or API credentials.
begin;
create table public.lumora_backups (
  user_id uuid primary key references auth.users(id) on delete cascade,
  snapshot jsonb not null,
  revision integer not null default 1 check (revision >= 1),
  updated_at timestamptz not null default now(),
  constraint lumora_backup_shape check (
    jsonb_typeof(snapshot) = 'object'
    and (snapshot ->> 'version' = '1') is true
    and (jsonb_typeof(snapshot -> 'prefs') = 'object') is true
    and octet_length(snapshot::text) <= 524288
  )
);
alter table public.lumora_backups enable row level security;
revoke all on public.lumora_backups from public, anon, authenticated;
grant select, insert, update on public.lumora_backups to authenticated;
create policy "Read own backup" on public.lumora_backups
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Insert own backup" on public.lumora_backups
  for insert to authenticated with check ((select auth.uid()) = user_id and revision = 1);
create policy "Update own backup" on public.lumora_backups
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
-- The caller uses revision in its UPDATE WHERE clause, so simultaneous devices cannot
-- silently overwrite a newer revision. Keep revision and server timestamps authoritative.
create function public.lumora_backup_revision()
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
revoke all on function public.lumora_backup_revision() from public, anon, authenticated;
create trigger lumora_backup_before_update before update on public.lumora_backups
  for each row execute function public.lumora_backup_revision();
commit;
