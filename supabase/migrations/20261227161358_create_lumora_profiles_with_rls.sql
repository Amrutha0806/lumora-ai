create table public.lumora_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  preferences jsonb not null default '{}'::jsonb check (jsonb_typeof(preferences) = 'object'),
  updated_at timestamptz not null default now()
);
alter table public.lumora_profiles enable row level security;
revoke all on table public.lumora_profiles from public, anon, authenticated;
grant select, insert, update on table public.lumora_profiles to authenticated;
create policy "Users can read own Lumora preferences" on public.lumora_profiles
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users can create own Lumora preferences" on public.lumora_profiles
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users can update own Lumora preferences" on public.lumora_profiles
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
