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
- CSP is tuned in Phase 7 after the final third-party surface is known.
- Imported legacy JSON is untrusted: zod validation, size limits, and no HTML
  interpolation.

## Current state (Phase 0)

Only the shell ships: Vite/React/TS, Tailwind tokens, theme, routing, header,
bottom navigation, placeholder pages, tooling, CI, and deployment config. Dexie,
domain modules, and Supabase are deliberately not started.
