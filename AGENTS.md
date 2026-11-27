# LevelUp 2027 — Engineering Contract

> This file is the project's source of truth for agents and contributors.
> The original `legacy/AGENTS.md` provided with the prototype was empty, so this
> contract was reconstructed from the product brief and the legacy MVP behavior.

## Product

LevelUp 2027 is a local-first habit, journal, and marathon-training PWA. The user
starts a 24-week zero-to-full-marathon plan on 2026-11-30. The app must remain
fully usable without a network and must never lose a check-in, journal entry, or
plan change.

Primary language is Indonesian (`lang="id"`). Copy, tone, and emoji usage follow
`legacy/mvp.html` unless a documented decision says otherwise.

## Target stack

- Vite + React + TypeScript (strict)
- Tailwind CSS v4 with CSS theme tokens
- `vite-plugin-pwa` with `injectManifest` and a custom service worker
- Dexie / IndexedDB as the UI source of truth
- Supabase: Auth, Postgres, RLS, Edge Functions, pg_cron/pg_net
- Vercel for hosting (production + preview)
- GitHub Actions for CI
- pnpm as package manager
- Vitest for unit/component tests, Playwright for e2e
- Sentry + Vercel Analytics/Speed Insights in production

## Commands

```bash
pnpm dev            # local development
pnpm build          # typecheck + production build
pnpm typecheck      # tsc --build --pretty false
pnpm lint           # ESLint
pnpm format         # Prettier
pnpm test           # Vitest (single run)
pnpm test:coverage  # Vitest + coverage
pnpm test:e2e       # Playwright
pnpm preview        # preview production build
```

## Folder structure

```text
.
├── docs/                     # architecture, roadmap, decisions, runbook, migration
├── e2e/                      # Playwright tests
├── legacy/                   # read-only legacy prototype (do not edit)
├── public/                   # static assets (icons, manifest, fonts if not bundled)
├── src/
│   ├── app/                  # shell, routing, providers
│   │   ├── layout/           # AppShell, Header, BottomNav, sheets
│   │   └── providers/        # theme, query, sync-status providers
│   ├── components/           # reusable presentational components
│   ├── features/             # feature slices: today, coach, stats, journal, settings
│   ├── lib/                  # date, ids, validation, storage, sound, haptics
│   ├── domain/               # PURE domain modules: scheduling, streak, xp, plan
│   ├── data/                 # Dexie schema, repositories, migrations, outbox
│   ├── sync/                 # pull/push engine, conflict handling
│   ├── services/             # Supabase client, auth, push, telemetry
│   ├── styles/               # Tailwind entry + theme tokens
│   ├── test/                 # test setup and fixtures
│   └── types/                # shared domain types
├── supabase/                 # migrations, seed, Edge Functions (Phase 4+)
├── .github/workflows/        # CI
├── vercel.json
└── vite.config.ts
```

Rules:

- `domain/` and `lib/date.ts` must be framework-free and side-effect free.
- UI never talks to Supabase directly; it reads/writes Dexie through repositories.
- Sync is the only writer to Supabase.
- No secrets in client code. Only the Supabase anon key may be public.
- Do not edit `legacy/mvp.html`; port from it.

## Domain rules (MVP parity unless documented)

1. **Local dates only.** A date key is `YYYY-MM-DD` in the user's configured
   timezone (default `Asia/Jakarta`). Never derive a date key from a UTC ISO
   string or `toISOString()`.
2. **Scheduling.** A habit is scheduled on a date when the date is on/after
   `createdAt` and the weekday is in `days` (JS weekday, 0 = Sunday).
3. **Streak.** Walk backwards from today. Non-scheduled days are skipped.
   `done` adds 1. `skipped` neither adds nor breaks. Today with no log does not
   break the streak. Any other missing day breaks it.
4. **XP.** 10 XP per completed habit log + 25 XP per perfect day. A perfect day
   needs at least one scheduled habit and every scheduled habit `done`.
   `level = floor(xp / 100) + 1`. Ranks are defined in `RANKS`.
5. **Check-in statuses.** `none | done | skipped | missed`. Counter habits
   (`target > 1`) increment count and become `done` at target; tapping a
   completed counter resets it.
6. **Plan.** 24 weeks, phases: Foundation (1–8), Base (9–16), Marathon (17–22),
   Taper/Race (23–24). Race date = start date + 167 days. Before start, active
   week is 1; after week 24, clamp to 24 (surface a finished state in the UI).
7. **Gates.** Gate 1 week 8, Gate 2 week 16, Gate 3 week 21. Status values:
   `passed | repeat | downgrade`; tapping the active status clears it.
8. **Plan sync.** One canonical marathon-run habit (kind `marathon_run`) is
   updated in place; run days are Tue/Thu/Sun for weeks 1–8 and
   Tue/Thu/Sat/Sun for weeks 9–24.
9. **Strength.** Strength A = Wednesday, Strength B = Friday. Adding the quick
   habits is idempotent per kind.
10. **Reset pack.** Six fixed habits. Deduplicate by a stable template id, not
    only by display name.
11. **Import.** Legacy bare-string logs map to `{ status, count: target }`.
    Legacy flags `isMarathonRun | isStrengthA | isStrengthB` map to `kind`.
    Validate with zod; report rejected rows; never partially overwrite data.
12. **Deletion.** Soft-delete for sync (tombstone). UI/XP treat the habit as
    deleted, matching the MVP; the confirmation must warn that historical XP
    can decrease. A future XP ledger is allowed only via a documented decision.

## Definition of done (per phase)

- `pnpm typecheck`, `pnpm lint`, `pnpm test`, and `pnpm build` pass locally and in CI.
- Domain behavior has tests that name the MVP behavior they protect.
- Date logic has timezone/DST tests; no UTC date-key shortcuts.
- New UI is keyboard accessible and has labels; sheets trap focus and restore it.
- Offline paths are exercised; sync failures never destroy local data.
- No console errors, no secrets, no `any`, no `@ts-ignore` without a comment.
- Docs are updated (`ARCHITECTURE`, `DECISIONS`, `ROADMAP`, runbook/migration).
- Work lands in small Conventional Commits; Phase 0–3 must ship before Supabase work.

## Conventions

- Conventional Commits: `feat:`, `fix:`, `chore:`, `docs:`, `test:`, `ci:`, `refactor:`.
- Prefer pure functions and discriminated unions over booleans and globals.
- Use UUIDs (`crypto.randomUUID()`) for ids; never derive ids from timestamps.
- All persistence writes go through repositories and record `updatedAt`.
- Use `Intl`/`toLocaleDateString('id-ID')` for display; keep storage in ISO date keys.
- Keep the app mobile-first at `max-w-[460px]` with safe-area support.
