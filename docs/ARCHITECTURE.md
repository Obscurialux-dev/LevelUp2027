# Architecture

LevelUp 2027 is a **local-first PWA**: the device database is the source of truth
for the UI, and the cloud is a backup/sync target. A missing network must never
block a check-in, journal entry, stats view, or coach action.

## System shape

```mermaid
flowchart LR
  subgraph Device
    UI[React UI\nroutes + sheets] -->|read/write via repositories| DB[(Dexie / IndexedDB)]
    UI --> DOMAIN[Pure domain\nscheduling · streak · XP · plan]
    DB --> HOOKS[useLiveQuery hooks]
    HOOKS --> UI
    DB --> OUTBOX[(Outbox)]
    SW[Service worker\nprecache + push] --> UI
  end

  subgraph Cloud
    OUTBOX -->|push mutations| API[Supabase Postgres + RLS]
    API -->|pull changes| DB
    CRON[pg_cron] --> EDGE[Edge Function\nsend-reminders]
    EDGE -->|Web Push / VAPID| PUSH[Push service]
  end

  PUSH --> SW
```

## Layers

| Layer     | Location         | Responsibility                                                       |
| --------- | ---------------- | -------------------------------------------------------------------- |
| App shell | `src/app`        | Routing, providers, header/nav, error boundaries                     |
| Features  | `src/features`   | Today, Coach, Stats, Journal, Settings screens                       |
| Domain    | `src/domain`     | Pure TypeScript: date keys, scheduling, streak, XP/level, plan/gates |
| Data      | `src/data`       | Dexie schema, repositories, migrations, outbox                       |
| Sync      | `src/sync`       | Pull/push, conflict resolution, retry/backoff, status store          |
| Services  | `src/services`   | Supabase client, auth, push, telemetry                               |
| UI kit    | `src/components` | Buttons, cards, dialogs/sheets, charts                               |

Dependencies point downward: features → domain/data → lib. Domain code has no
React, Dexie, network, or browser-storage imports so it can be tested at 90%+
coverage and reused by Edge Functions if needed.

## Data flow

1. A user action writes a domain mutation to Dexie inside a transaction.
2. The repository writes the entity plus an outbox row (`op`, `entity`, `id`,
   `payload`, `clientUpdatedAt`, `attempts`).
3. `useLiveQuery` re-renders the UI immediately from IndexedDB. No network wait.
4. When online and signed in, the sync engine drains the outbox with idempotent
   upserts. Failures stay in the outbox and retry with exponential backoff.
5. Pull applies server rows newer than the local cursor. Writes carry
   `updated_at`; the server ignores older writes. Deletes are tombstones.

Until Phase 5, the outbox and cloud columns exist only in the schema design;
local-only usage is fully functional.

## Dates and timezone

- Persisted date keys are `YYYY-MM-DD` local to the profile timezone
  (`Asia/Jakarta` default).
- `toISOString()` is never used to derive a day key.
- Day arithmetic is performed on calendar components, not on
  `(dateA - dateB) / 86_400_000`, to avoid DST/fractional-day bugs.
- UI display uses `Intl.DateTimeFormat('id-ID', …)`; storage remains sortable ISO.

## Identity and sync

- Local ids are UUID v4 so rows created offline can be upserted without a
  round-trip. Legacy ids are preserved on import when valid, otherwise remapped.
- Every mutable row has `created_at`, `updated_at`, and optional `deleted_at`.
- Conflicts are last-write-wins at field level with `updated_at`; the server
  rejects writes older than the stored `updated_at`. The outbox records the
  client timestamp used for the comparison.
- First sign-in offers to adopt local data (upload) or keep local-only. Nothing
  is deleted without an explicit choice.

## Offline and PWA

- Phase 0–3: Vite build, self-hosted fonts, no CDN runtime dependencies.
- Phase 3: `vite-plugin-pwa` with `injectManifest`; precache the app shell and
  built assets; custom service worker handles push and notification clicks.
- Updates use a toast prompt; no silent reload during an edit.
- Data persistence is IndexedDB; request `navigator.storage.persist()` after the
  first check-in and explain the result in Settings.

## Security

- Supabase RLS is the authorization boundary. Every table is keyed by `user_id`
  and policies compare `auth.uid()`.
- The service-role key and VAPID private key live only in Edge Function secrets.
- The first CSP shipped in Phase 3 via `vercel.json` (see below); Phase 7 tunes
  it after the final third-party surface is known.
- Imported legacy JSON is untrusted: zod validation, size limits, and no HTML
  interpolation.

## Service worker & offline (Phase 3)

`vite-plugin-pwa` with `strategies: 'injectManifest'` compiles `src/sw.ts`. The
worker precaches every build file (app shell, fonts, icons), calls
`cleanupOutdatedCaches`, and serves SPA navigations from the precached
`index.html` via a `NavigationRoute`. Updates are prompt-based
(`registerType: 'prompt'`): a new waiting worker triggers the
"Versi baru tersedia — Muat ulang" toast; reloading is strictly user-initiated
so unsaved sheet/journal input is never clobbered. The first install shows a
one-time "Siap dipakai offline" toast. `devOptions.enabled` runs the same
worker under `pnpm dev` (`/dev-sw.js?dev-sw`).

## Content-Security-Policy (vercel.json)

Enforced header, one directive per line for readability:

| Directive                                     | Value                          | Why                                                                                                                                |
| --------------------------------------------- | ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| `default-src`                                 | `'self'`                       | Everything must be same-origin by default                                                                                          |
| `script-src`                                  | `'self'`                       | No inline scripts (the theme pre-hydration lives in `public/theme-init.js`) and no eval; Vite bundles are hashed same-origin files |
| `style-src`                                   | `'self' 'unsafe-inline'`       | Compiled Tailwind from self; React `style={}` attributes need `unsafe-inline`                                                      |
| `img-src`                                     | `'self' data:`                 | App icons plus any inline data-URI images                                                                                          |
| `font-src`                                    | `'self' data:`                 | Self-hosted @fontsource woff2; one variable face is embedded as a data URI                                                         |
| `connect-src`                                 | `'self' https://*.supabase.co` | Phase 4 narrows the wildcard to the concrete project origin (deployment env)                                                       |
| `worker-src`                                  | `'self'`                       | The service worker script                                                                                                          |
| `manifest-src`                                | `'self'`                       | `/manifest.webmanifest`                                                                                                            |
| `object-src` / `base-uri` / `frame-ancestors` | `'none'` / `'self'` / `'none'` | Hardening: no plugins, no base hijack, no framing                                                                                  |

Any new third-party origin (analytics, Sentry, push endpoints) must be added to
`connect-src` deliberately in Phase 7.

## Performance budget (Phase 3)

Initial JS target: < 200 KB gzip. Coach, Stats and Journal routes are
lazy-loaded; Today (the start route) and Settings stay eager. Lighthouse CI
(`.github/workflows/lighthouse.yml` + `lighthouserc.json`) asserts performance,
accessibility and best-practices >= 90 against `pnpm build && pnpm preview`,
plus the `installable-manifest` audit (Lighthouse 10+ dropped the PWA category;
installability is asserted by audit instead). Run locally with:
`pnpm build && npx -y @lhci/cli@0.14.x autorun`.

## Current state (Phase 3)

Full feature port (Phase 2) plus the PWA layer: injectManifest service worker,
manifest with shortcuts, generated icon set, update/install UX, safe-area
padding, offline indicator, enforced CSP via vercel.json, lazy-loaded secondary
routes. Supabase, sync and push are not started.

Only the shell ships: Vite/React/TS, Tailwind tokens, theme, routing, header,
bottom navigation, placeholder pages, tooling, CI, and deployment config. Dexie,
domain modules, and Supabase are deliberately not started.

## Supabase schema & auth (Phase 4)

Migrations live in `supabase/migrations` (timestamped, additive — never edit an
applied one). Local stack: `pnpm db:start` (Docker), `pnpm db:reset` (apply
migrations fresh), `pnpm db:test` (pgTAP in `supabase/tests/rls-test.sql`),
`pnpm db:types` (regenerate `src/types/database.types.ts`). CI runs the same
steps in `.github/workflows/supabase.yml` (GitHub runners provide Docker).

### ER diagram

```mermaid
erDiagram
    auth_users ||--o| profiles : "id = profiles.id (cascade)"
    auth_users ||--o{ habits : "user_id (cascade)"
    auth_users ||--o{ journal_entries : "user_id (cascade)"
    auth_users ||--o{ gate_results : "user_id (cascade)"
    auth_users ||--o{ push_subscriptions : "user_id (cascade)"
    habits ||--o{ habit_logs : "habit_id (cascade)"
    habits ||--o{ reminder_dispatch : "habit_id (cascade)"

    profiles {
        uuid id PK "FK auth.users"
        text nickname
        text timezone "default Asia/Jakarta"
        enum theme "dark|light"
        boolean sound_enabled
        date marathon_start_date "default 2026-11-30"
        timestamptz updated_at
    }
    habits {
        uuid id PK
        uuid user_id FK "default auth.uid()"
        text name
        enum time_of_day "pagi|siang|malam"
        time reminder_time
        smallint__array days "0..6, >=1 entry"
        integer target "1..100"
        enum kind "custom|marathon_run|strength_a|strength_b"
        date created_on
        timestamptz archived_at
        timestamptz deleted_at
        timestamptz updated_at
    }
    habit_logs {
        uuid id PK
        uuid habit_id FK
        date log_date
        enum status "done|skipped|missed"
        integer count ">= 0"
        timestamptz deleted_at
        timestamptz updated_at
    }
    journal_entries {
        uuid id PK
        date entry_date
        text mood
        text note
        timestamptz updated_at
    }
    gate_results {
        text gate_id PK
        enum status "passed|repeat|downgrade"
        timestamptz updated_at
    }
    push_subscriptions {
        uuid id PK
        text endpoint UK
        text p256dh
        text auth
    }
    reminder_dispatch {
        uuid habit_id PK
        date log_date PK
        timestamptz sent_at
    }
```

Every synced table also carries `created_at` / `updated_at`; `habit_logs` and
`journal_entries` are UNIQUE on `(habit_id, log_date)` / `(user_id, entry_date)`.

### Triggers

| Trigger                | Behaviour                                                                                                               |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `*_set_updated_at`     | BEFORE UPDATE: `new.updated_at = now()`                                                                                 |
| `*_ignore_stale`       | BEFORE UPDATE: if `new.updated_at < old.updated_at` return NULL — the last-write-wins guard for the Phase 5 sync engine |
| `on_auth_user_created` | AFTER INSERT on `auth.users`: bootstrap `profiles` (security definer, `search_path = public`)                           |

`*_ignore_stale` is pinned with `PRECEDES` so the guard compares the client
timestamp before `set_updated_at` overwrites it.

### RLS policy table

RLS is enabled on every table. All policies compare the row owner with the
caller; `user_id` defaults to `auth.uid()` and update `WITH CHECK` keeps it
immutable. `reminder_dispatch` has **no** policies (service-role only).

| Table                | SELECT                 | INSERT                 | UPDATE                 | DELETE                 |
| -------------------- | ---------------------- | ---------------------- | ---------------------- | ---------------------- |
| `profiles`           | `id = auth.uid()`      | `id = auth.uid()`      | `id = auth.uid()`      | — (auth.users cascade) |
| `habits`             | `user_id = auth.uid()` | `user_id = auth.uid()` | `user_id = auth.uid()` | `user_id = auth.uid()` |
| `habit_logs`         | `user_id = auth.uid()` | `user_id = auth.uid()` | `user_id = auth.uid()` | `user_id = auth.uid()` |
| `journal_entries`    | `user_id = auth.uid()` | `user_id = auth.uid()` | `user_id = auth.uid()` | `user_id = auth.uid()` |
| `gate_results`       | `user_id = auth.uid()` | `user_id = auth.uid()` | `user_id = auth.uid()` | `user_id = auth.uid()` |
| `push_subscriptions` | `user_id = auth.uid()` | `user_id = auth.uid()` | `user_id = auth.uid()` | `user_id = auth.uid()` |
| `reminder_dispatch`  | —                      | —                      | —                      | — (service_role only)  |

Indexes: `(user_id, updated_at)` on habits/logs/journal/gates (sync pulls),
`push_subscriptions (user_id)`, plus the two UNIQUE composites.

Tests: `supabase/tests/rls-test.sql` (pgTAP) proves user B gets zero rows from
user A on every table, cannot insert into A's habit (FK + policy), anonymous
reads nothing, `reminder_dispatch` rejects authenticated writes, `user_id` is
immutable, and `delete_user()` cascades the account.

### Auth flow

`src/lib/supabase.ts` builds a lazy singleton from zod-validated
`VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`; without them the app stays in
local-only mode (`getSupabaseClient()` returns `null`). First run resolves as
local-only → `welcome` (screen with "Mulai tanpa akun" / "Masuk / Daftar") →
Google OAuth or email OTP on `/auth` → `/auth/callback`. Signing in or out never
touches local Dexie data (sync arrives in Phase 5); Settings shows the account
state, sign-out, and a two-step "Hapus akun & data" that calls the
`delete_user()` RPC (security definer; cascades through `auth.users`).

### How to add a migration

1. Create `supabase/migrations/<YYYYMMDDHHMMSS>_<name>.sql` — one timestamp,
   one concern, forward-only.
2. Apply locally: `pnpm db:reset` (replays every migration from zero).
3. If you changed columns/tables: `pnpm db:types` and commit the regenerated
   `src/types/database.types.ts`.
4. Update/extend `supabase/tests/rls-test.sql` for any new table or policy.
5. CI runs reset + tests on every PR; never edit an applied migration — add a
   new one instead.
