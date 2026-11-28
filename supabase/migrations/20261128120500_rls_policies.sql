-- LevelUp 2027 — Row Level Security.
-- Policy shape everywhere: the row belongs to the caller (auth.uid() = user_id;
-- profiles compare id). `user_id` defaults to auth.uid() at insert and is made
-- immutable by update policies that only ever SET user_id = user_id.
-- reminder_dispatch is service-role only: RLS enabled, no policies, so clients
-- (anon/authenticated) can never read or write it.

alter table public.profiles enable row level security;
alter table public.habits enable row level security;
alter table public.habit_logs enable row level security;
alter table public.journal_entries enable row level security;
alter table public.gate_results enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.reminder_dispatch enable row level security;

-- ---------------------------------------------------------------------------
-- profiles (id = auth.uid())
-- ---------------------------------------------------------------------------

create policy "profiles_select_own" on public.profiles
  for select using (id = auth.uid());

create policy "profiles_insert_own" on public.profiles
  for insert with check (id = auth.uid());

create policy "profiles_update_own" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

-- profiles rows are deleted via auth.users cascade (account deletion); no
-- client delete policy on purpose.

-- ---------------------------------------------------------------------------
-- habits
-- ---------------------------------------------------------------------------

create policy "habits_select_own" on public.habits
  for select using (user_id = auth.uid());

create policy "habits_insert_own" on public.habits
  for insert with check (user_id = auth.uid());

create policy "habits_update_own" on public.habits
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "habits_delete_own" on public.habits
  for delete using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- habit_logs
-- ---------------------------------------------------------------------------

create policy "habit_logs_select_own" on public.habit_logs
  for select using (user_id = auth.uid());

create policy "habit_logs_insert_own" on public.habit_logs
  for insert with check (user_id = auth.uid());

create policy "habit_logs_update_own" on public.habit_logs
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "habit_logs_delete_own" on public.habit_logs
  for delete using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- journal_entries
-- ---------------------------------------------------------------------------

create policy "journal_entries_select_own" on public.journal_entries
  for select using (user_id = auth.uid());

create policy "journal_entries_insert_own" on public.journal_entries
  for insert with check (user_id = auth.uid());

create policy "journal_entries_update_own" on public.journal_entries
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "journal_entries_delete_own" on public.journal_entries
  for delete using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- gate_results
-- ---------------------------------------------------------------------------

create policy "gate_results_select_own" on public.gate_results
  for select using (user_id = auth.uid());

create policy "gate_results_insert_own" on public.gate_results
  for insert with check (user_id = auth.uid());

create policy "gate_results_update_own" on public.gate_results
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "gate_results_delete_own" on public.gate_results
  for delete using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- push_subscriptions
-- ---------------------------------------------------------------------------

create policy "push_subscriptions_select_own" on public.push_subscriptions
  for select using (user_id = auth.uid());

create policy "push_subscriptions_insert_own" on public.push_subscriptions
  for insert with check (user_id = auth.uid());

create policy "push_subscriptions_update_own" on public.push_subscriptions
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "push_subscriptions_delete_own" on public.push_subscriptions
  for delete using (user_id = auth.uid());

-- reminder_dispatch: RLS enabled above, NO policies — anonymous and
-- authenticated roles are denied by default; only service_role bypasses RLS.

-- ---------------------------------------------------------------------------
-- Account deletion (Settings "Hapus akun & data"): removes the auth.users row;
-- every table references auth.users with ON DELETE CASCADE, so all user data
-- goes with it. Security definer because auth.users is not client-readable.
-- ---------------------------------------------------------------------------

create function public.delete_user()
returns void
language sql
security definer
set search_path = 'public'
as $$
  delete from auth.users where id = auth.uid();
$$;

revoke all on function public.delete_user() from public;
grant execute on function public.delete_user() to authenticated;
