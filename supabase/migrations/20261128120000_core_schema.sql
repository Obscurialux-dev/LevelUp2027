-- LevelUp 2027 — core schema (tables, enums, triggers, indexes).
-- Additive by design: never edit an applied migration; add a new one.

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

create type public.habit_time_of_day as enum ('pagi', 'siang', 'malam');

create type public.habit_kind as enum
  ('custom', 'marathon_run', 'strength_a', 'strength_b');

create type public.habit_log_status as enum ('done', 'skipped', 'missed');

create type public.gate_status as enum ('passed', 'repeat', 'downgrade');

create type public.app_theme as enum ('dark', 'light');

-- ---------------------------------------------------------------------------
-- updated_at maintenance + last-write-wins guard (DECISIONS: sync conflict
-- policy is LWW by client updated_at; a BEFORE UPDATE trigger ignores rows
-- older than the stored one).
-- ---------------------------------------------------------------------------

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create function public.ignore_stale_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- The client stamped updated_at before sending; if it is older than what we
  -- store, a newer version already exists here — drop the incoming row.
  if new.updated_at < old.updated_at then
    return null;
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null default '',
  timezone text not null default 'Asia/Jakarta',
  theme public.app_theme not null default 'dark',
  sound_enabled boolean not null default true,
  marathon_start_date date not null default date '2026-11-30',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- habits
-- ---------------------------------------------------------------------------

create table public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 80),
  time_of_day public.habit_time_of_day not null,
  reminder_time time not null default '07:00',
  color text not null default 'indigo',
  icon text not null default '🎯',
  days smallint[] not null default '{0,1,2,3,4,5,6}'
    check (array_length(days, 1) >= 1 and days <@ array[0,1,2,3,4,5,6]::smallint[]),
  target integer not null default 1 check (target between 1 and 100),
  unit text not null default '',
  kind public.habit_kind not null default 'custom',
  created_on date not null default current_date,
  archived_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- habit_logs
-- ---------------------------------------------------------------------------

create table public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  habit_id uuid not null references public.habits (id) on delete cascade,
  log_date date not null,
  status public.habit_log_status not null,
  count integer not null default 0 check (count >= 0),
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (habit_id, log_date)
);

-- ---------------------------------------------------------------------------
-- journal_entries
-- ---------------------------------------------------------------------------

create table public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  entry_date date not null,
  mood text not null default '🔥',
  note text not null check (length(trim(note)) between 1 and 4000),
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, entry_date)
);

-- ---------------------------------------------------------------------------
-- gate_results
-- ---------------------------------------------------------------------------

create table public.gate_results (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  gate_id text not null,
  status public.gate_status not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, gate_id)
);

-- ---------------------------------------------------------------------------
-- push_subscriptions (used in Phase 6)
-- ---------------------------------------------------------------------------

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text not null default '',
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- reminder_dispatch (service-role only; no client policies — see RLS migration)
-- ---------------------------------------------------------------------------

create table public.reminder_dispatch (
  habit_id uuid not null references public.habits (id) on delete cascade,
  log_date date not null,
  sent_at timestamptz not null default now(),
  primary key (habit_id, log_date)
);

-- ---------------------------------------------------------------------------
-- Indexes for the sync engine (pull by updated_at) and common filters
-- ---------------------------------------------------------------------------

create index habits_user_updated_idx on public.habits (user_id, updated_at);
create index habit_logs_user_updated_idx on public.habit_logs (user_id, updated_at);
create index journal_entries_user_updated_idx on public.journal_entries (user_id, updated_at);
create index gate_results_user_updated_idx on public.gate_results (user_id, updated_at);
create index push_subscriptions_user_idx on public.push_subscriptions (user_id);
-- habit_logs unique (habit_id, log_date) already provides that composite index.

-- ---------------------------------------------------------------------------
-- Triggers: updated_at + stale-update guard on every synced table
-- ---------------------------------------------------------------------------

create trigger habits_set_updated_at
  before update on public.habits
  for each row execute function public.set_updated_at();

create trigger habits_ignore_stale
  before update on public.habits
  for each row execute function public.ignore_stale_update();

create trigger habit_logs_set_updated_at
  before update on public.habit_logs
  for each row execute function public.set_updated_at();

create trigger habit_logs_ignore_stale
  before update on public.habit_logs
  for each row execute function public.ignore_stale_update();

create trigger journal_entries_set_updated_at
  before update on public.journal_entries
  for each row execute function public.set_updated_at();

create trigger journal_entries_ignore_stale
  before update on public.journal_entries
  for each row execute function public.ignore_stale_update();

create trigger gate_results_set_updated_at
  before update on public.gate_results
  for each row execute function public.set_updated_at();

create trigger gate_results_ignore_stale
  before update on public.gate_results
  for each row execute function public.ignore_stale_update();

-- ---------------------------------------------------------------------------
-- profiles bootstrap: every new auth.users row gets a profile
-- (security definer because RLS on profiles would block the insert)
-- ---------------------------------------------------------------------------

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = 'public'
as $$
begin
  insert into public.profiles (id) values (new.id)
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Make the guard-vs-stamp order explicit (guard must see the client stamp).
alter trigger habits_ignore_stale on public.habits
  precedes habits_set_updated_at;
alter trigger habit_logs_ignore_stale on public.habit_logs
  precedes habit_logs_set_updated_at;
alter trigger journal_entries_ignore_stale on public.journal_entries
  precedes journal_entries_set_updated_at;
alter trigger gate_results_ignore_stale on public.gate_results
  precedes gate_results_set_updated_at;
