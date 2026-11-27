# LevelUp 2027 — Agent Guide

## Product

Mobile-first PWA for habit & self-improvement tracking. Indonesian UI (id-ID).
Features: daily habit check-in (Pagi/Siang/Malam groups), weekly calendar strip, gamification
(XP, levels, ranks), 13-week stats heatmap, mood journal, and a 24-week "zero to full marathon"
running coach with 3 graduation gates, strength routines and a workout timer.
Each account owns its own data. Primary usage: phone, installed to home screen, frequently offline
(e.g. checking in at 05:30 with bad signal).

The original single-file prototype is at `legacy/mvp.html`. It is the SOURCE OF TRUTH for business
rules, copy text and visual design. Read it before changing any domain logic. Do not edit it.

## Stack (do not swap or add major deps without asking)

- Vite + React 19 + TypeScript (strict, no `any`) — SPA, no SSR
- Tailwind CSS v4 via `@tailwindcss/vite`; class-based dark mode
  (`@custom-variant dark (&:where(.dark, .dark *));`); design tokens in `@theme`
- `vite-plugin-pwa` with `strategies: 'injectManifest'` (custom `src/sw.ts`), `registerType: 'prompt'`
- Supabase: Postgres + RLS, Auth, Edge Functions (Deno), pg_cron + pg_net; `@supabase/supabase-js` v2
- Local-first: Dexie (IndexedDB) is the UI's source of truth; background sync to Supabase via an outbox
- Zustand for ephemeral UI state only. TanStack Query for async server calls (auth, push subscribe, sync status)
- React Router (data router), react-hook-form + zod, date-fns, lucide-react, vaul (bottom sheets)
- Fonts self-hosted via `@fontsource-variable/inter` and `@fontsource/jetbrains-mono` (no Google Fonts CDN)
- Vitest + Testing Library (unit/component), Playwright (e2e + offline test)
- ESLint + Prettier, pnpm, Husky + lint-staged
- Deploy: Vercel (Git integration, preview per PR). CI: GitHub Actions

## Folder structure

```
.
├─ AGENTS.md
├─ legacy/mvp.html                  # reference only
├─ docs/                            # ROADMAP.md, ARCHITECTURE.md, MIGRATION.md, DECISIONS.md
├─ .github/workflows/ci.yml
├─ supabase/
│  ├─ config.toml
│  ├─ migrations/                   # timestamped SQL, never edit applied ones
│  ├─ functions/send-reminders/
│  └─ seed.sql
├─ public/                          # icons (192, 512, maskable, apple-touch), favicon
├─ e2e/                             # Playwright specs
├─ src/
│  ├─ main.tsx
│  ├─ sw.ts                         # service worker (precache + push + notificationclick)
│  ├─ app/                          # router, providers, AppShell, Header, BottomNav, ErrorBoundary
│  ├─ components/ui/                # Button, Sheet, Toast, ProgressRing, EmptyState, ...
│  ├─ features/
│  │  ├─ auth/
│  │  ├─ habits/                    # components/, hooks/, schema.ts, repository.ts, templates.ts
│  │  ├─ today/
│  │  ├─ coach/                     # data/marathonPlan.ts, data/gates.ts, data/strength.ts, WorkoutTimer
│  │  ├─ stats/                     # Heatmap, charts
│  │  ├─ journal/
│  │  ├─ gamification/              # xp.ts, ranks.ts, LevelUpToast
│  │  ├─ notifications/             # push subscribe, permission UX
│  │  └─ settings/                  # profile, theme, sound, import/export, danger zone
│  ├─ lib/
│  │  ├─ supabase.ts
│  │  ├─ db/                        # Dexie schema, outbox, migrations
│  │  ├─ sync/                      # push/pull engine, conflict rules, status store
│  │  ├─ date.ts                    # dateKey helpers (local-date based)
│  │  ├─ audio.ts                   # WebAudio sound effects
│  │  └─ haptics.ts
│  ├─ styles/index.css
│  └─ types/database.types.ts       # generated: `supabase gen types typescript`
└─ vercel.json
```

Rules: feature folders own their components/hooks/schemas. Pure domain logic (streak, XP, scheduling,
plan dates) lives in plain `.ts` files with zero React/Dexie/Supabase imports, so it is unit-testable.
Components stay under ~200 lines; split when bigger. Named exports, no barrel files deeper than one level.

## Domain rules (ported from MVP — keep behavior identical unless a deliberate change is listed)

- **Habit**: name, timeOfDay (pagi|siang|malam), reminder `HH:mm`, color
  (indigo|emerald|amber|rose|purple|blue), emoji icon, `days` = weekday ints 0–6 (0 = Sunday),
  `target` ≥ 1, `unit`, `createdOn` (date), `kind`
  (`custom|marathon_run|strength_a|strength_b`; replaces MVP flags isMarathonRun/isStrengthA/isStrengthB).
- **Scheduled on date D** ⇔ D ≥ createdOn AND weekday(D) ∈ days.
- **Log** per (habit, date): status `done|skipped|missed` + `count`. Legacy MVP entries may be a bare
  string (`'done'`) → treat as `{status, count: status==='done' ? target : 0}`. No row = "none".
- **Streak**: walk backwards from today over scheduled days only. `done` +1; `skipped` neither adds nor
  breaks; today with no log doesn't break; anything else breaks. Stop at createdOn.
- **XP** = 10 × (done logs) + 25 × (perfect days). Perfect day = ≥1 habit scheduled and ALL scheduled
  habits done. Level = floor(XP/100)+1. XP is DERIVED, never stored as source of truth.
  _Deliberate change_: archived habits' logs still count, so archiving never lowers XP; perfect-day
  only counts habits that were scheduled that day (MVP counted done habits regardless of schedule).
- **Ranks** by min level: 1 Pemula Bangkit 🌱, 2 Pejuang Konsisten ⚡, 4 Ksatria Fokus 🛡️,
  6 Master Produktivitas 🔥, 10 Legenda 2027 👑 (quotes in `legacy/mvp.html`).
- **Reset pack**: 6 template habits (see `applyResetPack` in MVP).
- **Marathon coach**: 24 weeks, 4 phases (Fondasi 1–8, Basis 9–16, Maraton 17–22, Taper/Race 23–24).
  Gates at week 8, 16, 21 with status `passed|repeat|downgrade`. Run days: weeks ≤ 8 → Tue/Thu/Sun;
  weeks > 8 → Tue/Thu/Sat/Sun. Strength A = Wed 17:30, Strength B = Fri 17:30.
  Move plan data to typed TS (`as const`) WITHOUT changing content. The MVP hardcodes date-range strings
  ("30 Nov – 6 Des") — production must COMPUTE them from `marathonStartDate` (default 2026-11-30, a Monday).
- **Dates**: a "day" is the user's LOCAL calendar date as `YYYY-MM-DD`. NEVER derive it via
  `toISOString()`/UTC. Store as Postgres `date`. Profile has `timezone` (default `Asia/Jakarta`);
  server-side reminder logic must evaluate "today" and "now" in that timezone.

## Data & sync rules

- All primary keys are client-generated UUIDs (`crypto.randomUUID()`), so records can be created offline.
- Every synced table has `user_id`, `created_at`, `updated_at`, `deleted_at` (soft delete, for sync).
- UI reads/writes ONLY Dexie. The sync engine pushes the outbox and pulls `updated_at > lastPulledAt`.
- Conflict policy: last-write-wins by client `updated_at`; a BEFORE UPDATE trigger ignores incoming rows
  older than the stored one. Document known limits in `docs/ARCHITECTURE.md`.
- Sync triggers: after each mutation (debounced), on `online`, on `visibilitychange` → visible, on app start.
  Exponential backoff; never block UI; never lose outbox items.
- Auth supports **local-only mode** (no account) and signed-in mode. On first sign-in, local data is
  adopted by the account and pushed. Never silently discard local data.
- RLS enabled on EVERY table; policies `auth.uid() = user_id` for select/insert/update/delete. Index
  `user_id` and common filters. Unique `(habit_id, log_date)` on logs, `(user_id, entry_date)` on journals.
- Only the anon/publishable key is ever in the client. `service_role` and VAPID private key exist only as
  Edge Function secrets. Never commit secrets; keep `.env.example` up to date.

## PWA & notifications rules

- Installable: manifest (lang `id`, `display: standalone`, theme/background `#0B0F19`, maskable icons,
  shortcuts to Today and "Tambah kebiasaan"). Generate icons with `@vite-pwa/assets-generator`.
- App shell precached; app must fully work offline for check-in, journal, stats and coach.
- Update flow: when a new SW is waiting, show a toast "Versi baru tersedia — Muat ulang". No silent reload.
- `viewport-fit=cover`, handle `env(safe-area-inset-*)` for header/bottom nav/FAB. Do NOT disable zoom
  (the MVP's `maximum-scale=1, user-scalable=no` is an accessibility bug — remove it).
- Reminders = Web Push (VAPID). The MVP's `setInterval` watcher only works with the app open; remove it.
  Ask permission only from a user gesture, with a pre-prompt explaining value. On iOS, push only works for
  installed PWAs (16.4+): show an "Add to Home Screen" hint instead of a dead permission button.
- Server scheduling: pg_cron (every minute) → pg_net → Edge Function `send-reminders`. Dedupe via
  `reminder_dispatch (habit_id, log_date)` unique. Delete subscriptions on 404/410.

## Security

- No `innerHTML` / `dangerouslySetInnerHTML` with user content (React escaping only).
- Validate all external input with zod (forms, imported JSON, Edge Function payloads).
- Set security headers + CSP in `vercel.json`; `sw.js` served with `Cache-Control: no-cache`;
  SPA fallback rewrite to `/index.html`.

## UI/UX rules

- Keep the MVP's visual identity: dark-first, tokens darkbg `#0B0F19`, darkcard `#131A2B`, darkborder `#1E293B`,
  Inter + JetBrains Mono, indigo→purple→pink accents, container max-width 460px centered.
- Touch targets ≥ 44px. Respect `prefers-reduced-motion`. Keyboard + screen-reader accessible modals/sheets
  (focus trap, Esc, aria labels). Contrast AA.
- All user-facing strings Bahasa Indonesia, centralized in `src/locales/id.ts` (no scattered literals in new code).
- Replace Tone.js (heavy) with small WebAudio helpers in `lib/audio.ts`; lazy-init on first user gesture.
- Sync status badge replaces "Tersimpan lokal": Offline / Menyinkronkan / Tersinkron / Gagal sinkron (tap = retry).

## Commands (keep these working, document in README)

`pnpm dev` · `pnpm build` · `pnpm preview` · `pnpm typecheck` · `pnpm lint` · `pnpm test` · `pnpm e2e`
· `pnpm db:start` (supabase start) · `pnpm db:reset` · `pnpm db:types`

## Definition of done (every task)

1. `pnpm typecheck && pnpm lint && pnpm test && pnpm build` all pass.
2. New domain logic has unit tests (streak, XP, scheduling, plan-date computation are mandatory).
3. No console errors; Lighthouse PWA installable; works offline where specified.
4. Docs updated if architecture/decisions changed. Conventional Commits. One phase = one branch/PR.

## Working agreement

- Plan first, then implement. For anything ambiguous, state the assumption in `docs/DECISIONS.md` and proceed
  with the safest default; only stop to ask when a choice is expensive to reverse.
- Do not expand scope beyond the current phase. Do not rewrite working code "for style".
- Never run destructive commands (db reset on a remote project, force push, deleting migrations) without asking.
