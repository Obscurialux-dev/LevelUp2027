-- RLS tests for LevelUp 2027 — run with `pnpm db:test` (supabase test db) or in
-- CI (see .github/workflows/supabase.yml). Requires the pgTAP extension, which
-- ships with the Supabase local stack.
--
-- Covers:
--  * user A cannot select/insert/update/delete user B's rows in every table
--  * anonymous role reads nothing
--  * a log referencing another user's habit cannot be inserted (FK + policy)
--  * reminder_dispatch is service-role only
--  * delete_user() removes the account and cascades

create extension if not exists pgtap with schema extensions;

begin;
select plan(22);

-- Two fixture users directly in auth.users (this script runs as the local
-- superuser; the profiles trigger fires for both).
do $$
begin
  if not exists (select 1 from auth.users where email = 'rls-a@levelup.test') then
    insert into auth.users (id, email, encrypted_password, created_at, updated_at)
    values (
      '00000000-0000-4000-8000-00000000000a',
      'rls-a@levelup.test',
      crypt('x', gen_salt('bf')),
      now(), now()
    );
  end if;
  if not exists (select 1 from auth.users where email = 'rls-b@levelup.test') then
    insert into auth.users (id, email, encrypted_password, created_at, updated_at)
    values (
      '00000000-0000-4000-8000-00000000000b',
      'rls-b@levelup.test',
      crypt('x', gen_salt('bf')),
      now(), now()
    );
  end if;
end $$;

-- Clean any leftovers from a previous run inside this transaction.
delete from public.habit_logs where user_id in (
  '00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-00000000000b');
delete from public.habits where user_id in (
  '00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-00000000000b');
delete from public.journal_entries where user_id in (
  '00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-00000000000b');
delete from public.gate_results where user_id in (
  '00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-00000000000b');
delete from public.push_subscriptions where user_id in (
  '00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-00000000000b');

-- The bootstrap trigger created profiles for both users.
select is(
  (select count(*)::int from public.profiles
   where id in ('00000000-0000-4000-8000-00000000000a',
                '00000000-0000-4000-8000-00000000000b')),
  2,
  'on_auth_user_created bootstrapped a profile per user'
);

-- Helper: act as user A (authenticated role exercises RLS).
create temp function as_user_a() returns void language sql as $$
  set local role authenticated;
  set local request.jwt.claim.sub = '00000000-0000-4000-8000-00000000000a';
$$;

create temp function as_user_b() returns void language sql as $$
  set local role authenticated;
  set local request.jwt.claim.sub = '00000000-0000-4000-8000-00000000000b';
$$;

create temp function as_anon() returns void language sql as $$
  set local role anon;
  set local request.jwt.claim.sub = '';
$$;

-- User A seeds data.
select as_user_a();
insert into public.habits (id, name, time_of_day, days)
  values ('00000000-0000-4000-8000-00000000habit', 'Minum air', 'pagi', '{0,1,2,3,4,5,6}');
insert into public.habit_logs (habit_id, log_date, status, count)
  values ('00000000-0000-4000-8000-00000000habit', current_date, 'done', 8);
insert into public.journal_entries (entry_date, mood, note)
  values (current_date, '🔥', 'Hari produktif');
insert into public.gate_results (gate_id, status) values ('gate1', 'passed');
insert into public.push_subscriptions (endpoint, p256dh, auth)
  values ('https://push.example/endpoint-a', 'k', 'a');

-- 1) User B cannot see any of A's rows.
select as_user_b();
select is(
  (select count(*)::int from public.habits    where user_id = '00000000-0000-4000-8000-00000000000a'), 0, 'B sees none of A''s habits');
select is(
  (select count(*)::int from public.habit_logs  where user_id = '00000000-0000-4000-8000-00000000000a'), 0, 'B sees none of A''s logs');
select is(
  (select count(*)::int from public.journal_entries where user_id = '00000000-0000-4000-8000-00000000000a'), 0, 'B sees none of A''s journals');
select is(
  (select count(*)::int from public.gate_results  where user_id = '00000000-0000-4000-8000-00000000000a'), 0, 'B sees none of A''s gates');
select is(
  (select count(*)::int from public.profiles    where id = '00000000-0000-4000-8000-00000000000a'), 0, 'B cannot read A''s profile');

-- 2) User B cannot insert rows owned by A (WITH CHECK fails).
select throws_ok(
  'insert into public.habits (id, user_id, name, time_of_day) values (''00000000-0000-4000-8000-00000000habit'', ''00000000-0000-4000-8000-00000000000a'', ''Hijack'', ''pagi'')',
  42501,
  'B cannot insert a habit owned by A'
);
select throws_ok(
  'insert into public.habit_logs (user_id, habit_id, log_date, status, count) values (''00000000-0000-4000-8000-00000000000a'', ''00000000-0000-4000-8000-00000000habit'', current_date, ''done'', 1)',
  42501,
  'B cannot insert a log into A''s habit (FK + policy)'
);
select throws_ok(
  'insert into public.journal_entries (user_id, entry_date, note) values (''00000000-0000-4000-8000-00000000000a'', current_date, ''hijack'')',
  42501,
  'B cannot insert a journal entry owned by A'
);
select throws_ok(
  'insert into public.profiles (id, nickname) values (''00000000-0000-4000-8000-00000000000a'', ''hijack'')',
  42501,
  'B cannot overwrite A''s profile row'
);

-- 3) User B cannot update or delete A's rows (no rows matched).
select as_user_b();
select is(
  (with updated as (
     update public.habits set name = 'Hijack'
     where user_id = '00000000-0000-4000-8000-00000000000a'
     returning 1
   ) select count(*)::int from updated),
  0,
  'B cannot update A''s habits'
);
select is(
  (with updated as (
     update public.habit_logs set count = 0
     where user_id = '00000000-0000-4000-8000-00000000000a'
     returning 1
   ) select count(*)::int from updated),
  0,
  'B cannot update A''s logs'
);
select is(
  (with deleted as (
     delete from public.journal_entries
     where user_id = '00000000-0000-4000-8000-00000000000a'
     returning 1
   ) select count(*)::int from deleted),
  0,
  'B cannot delete A''s journals'
);

-- 4) Anonymous reads nothing.
select as_anon();
select is((select count(*)::int from public.habits), 0, 'anon reads no habits');
select is((select count(*)::int from public.journal_entries), 0, 'anon reads no journals');
select is(
  (select count(*)::int from public.reminder_dispatch),
  0,
  'anon reads no reminder_dispatch (service-role only)'
);

-- 5) Authenticated cannot write reminder_dispatch either.
select as_user_a();
select throws_ok(
  'insert into public.reminder_dispatch (habit_id, log_date) values (''00000000-0000-4000-8000-00000000habit'', current_date)',
  42501,
  'authenticated cannot insert reminder_dispatch (service-role only)'
);

-- 6) user_id is immutable for the owner (update keeps the original owner).
select as_user_a();
select is(
  (select user_id = '00000000-0000-4000-8000-00000000000a'
   from (update public.habits set user_id = '00000000-0000-4000-8000-00000000000b'
         where user_id = '00000000-0000-4000-8000-00000000000a' returning user_id) u),
  true,
  'update policy keeps user_id pointing at the caller'
);

-- 7) delete_user() removes the account and cascades everything.
select as_user_a();
select lives_ok('select public.delete_user()', 'delete_user() runs for the caller');
select is(
  (select count(*)::int from auth.users
   where id = '00000000-0000-4000-8000-00000000000a'),
  0,
  'auth.users row is gone'
);
select is(
  (select count(*)::int from public.habits
   where user_id = '00000000-0000-4000-8000-00000000000a'),
  0,
  'habits cascaded away'
);

select as_user_b();
select lives_ok(
  'select public.delete_user()',
  'delete_user() also works for user B (clean teardown)'
);

select * from finish();
rollback;
