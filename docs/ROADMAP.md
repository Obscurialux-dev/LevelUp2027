# Roadmap

**Phase 0 — Foundation**

- [x] Scaffold Vite React TS with pnpm; strict tsconfig; Tailwind v4; ESLint, Prettier, Husky + lint-staged; Vitest; Playwright skeleton.
- [x] Folder structure from AGENTS.md; `.env.example`; README with commands; `vercel.json` (SPA rewrite, headers, sw no-cache).
- [x] GitHub Actions `ci.yml` (typecheck, lint, test, build) on PR and main.
- [x] Self-hosted fonts, theme tokens, dark/light toggle, AppShell + Header + BottomNav + routes for 4 tabs (placeholders).
- [x] Accept: CI green; `pnpm dev` shows shell with working tab navigation and theme toggle.

**Phase 1 — Domain core + local data (no UI polish yet)**

- [x] `lib/date.ts`; pure domain modules: scheduling, streak, XP/level/rank, plan-date computation; marathon plan / gates / strength data as typed TS.
- [x] Dexie schema + repositories for habits, logs, journals, profile/settings, gate results; hooks via `useLiveQuery`.
- [x] Unit tests ported from MVP behavior (include edge cases: skipped days, today unlogged, habit created mid-week, legacy string logs, DST-free but timezone-safe date handling).
- [x] Accept: domain modules, repositories and the backup/import round-trip are covered by the unit tests the queue asked for (slim test policy — coverage thresholds dropped; see docs/DECISIONS.md).

**Phase 2 — Feature port (parity, no unit tests)**

- [x] First steps: foundations — `src/locales/id.ts`, UI primitives (Button, Sheet, Toast, ProgressRing, EmptyState), `lib/audio.ts` + `lib/haptics.ts` (no Tone.js).
- [x] Today (progress ring, grouped habit list, tap/menu actions, empty state, reset pack), habit create/edit/delete sheet with templates, weekly calendar strip + past-date mode, gamification header + level-up toast.
- [x] Stats (13-week heatmap + stats), Journal (mood + note with draft), Coach (roadmap, week detail, gates, start date, sync-week-to-tracker, strength routines, workout timer), Settings.
- [x] Import (from MVP JSON, preview → merge/replace → report) + Export (JSON). Document the import steps in `docs/MIGRATION.md`.
- [x] Parity: `docs/PARITY.md` (MVP feature → status → notes) + manual browser check by the human (no component/UI tests in this phase).
- [x] Accept: side-by-side with `legacy/mvp.html`, every feature works identically; keyboard/screen-reader pass on sheets.

**Phase 3 — PWA hardening + first deploy**

- [x] vite-plugin-pwa injectManifest, manifest, icons (assets-generator), safe-area handling, update toast, offline e2e test (Playwright: load, go offline, check in, reload).
- [ ] Connect repo to Vercel — **push `phase-3-finish` and open the PR; Vercel connect + Lighthouse run happen on the remote** (CI config is in-repo); production + preview deploys; Lighthouse PWA/perf/a11y ≥ 90.
- [ ] Accept: installable on Android Chrome and iOS Safari; app usable offline; deployed URL live. **This is the "start using it" milestone.**

**Phase 4 — Supabase schema & auth**

- [ ] `supabase init`; migrations for profiles, habits, habit_logs, journal_entries, gate_results, push_subscriptions, reminder_dispatch with enums, checks, indexes, `updated_at` trigger (+ older-write-ignored rule), RLS policies, and a `profiles` auto-create trigger on signup.
- [ ] Generate types. Auth UI: Welcome (local-only vs sign in), Google OAuth + email OTP/magic link, sign-out, delete account (cascade).
- [ ] RLS tests (SQL or pgTAP) proving a user cannot read/write another user's rows.
- [ ] Accept: `pnpm db:reset` builds cleanly; RLS tests pass.

**Phase 5 — Sync engine**

- [ ] Outbox + push/pull engine, status store + badge, adopt-local-data-on-first-login flow, conflict handling, retry/backoff.
- [ ] Tests with a mocked Supabase client (offline→online, two-device edit, soft delete, interrupted sync).
- [ ] Accept: no data loss in the scenarios above; second device sees changes after pull.

**Phase 6 — Push reminders**

- [ ] Custom SW push + notificationclick (open `/today`), subscribe/unsubscribe flow with permission pre-prompt and iOS install hint.
- [ ] Edge Function `send-reminders` (VAPID via secrets, per-user timezone, dedupe, expired-subscription cleanup) + pg_cron/pg_net schedule migration.
- [ ] Remove the MVP `setInterval` watcher. Document key generation & secrets in README.
- [ ] Accept: reminder arrives with app closed on Android; iOS works when installed; no duplicate sends.

**Phase 7 — Production readiness**

- [ ] Sentry (errors, release tagging), Vercel Analytics/Speed Insights, CSP tuned, error boundaries, empty/error states, e2e happy paths (sign-in mocked, check-in, coach sync), privacy/terms placeholder pages, backup/restore verified.
- [ ] Docs: ARCHITECTURE.md (diagrams as mermaid), DECISIONS.md, runbook (rotate VAPID keys, restore backup, migration policy).
- [ ] Accept: checklist in `docs/RELEASE_CHECKLIST.md` all ticked.

**Phase 8 — Stretch (only if asked)**

- [ ] notification action buttons, widgets/shortcuts, weekly review email, i18n (en), Capacitor wrapper.
