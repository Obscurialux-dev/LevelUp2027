# Task Queue

Rules: work top to bottom. A task is done only when its Verify command passes and the work is committed.
Branches: Phase 1 -> `phase-1-domain-data`, Phase 2 -> `phase-2-feature-port`, Phase 3 -> `phase-3-pwa-deploy`.
Before starting a phase, make sure the previous phase branch is merged or branch from it (check `git branch`).

## Test policy (strict)

- Existing tests (legacy, schemas, marathon, stats, repositories, date, streak, xp, logs, scheduling) stay as they are. Do not delete or expand them.
- Only these new tests are allowed: T1.6, T3.4, and T5.2 (ONE file, sync.test.ts).
- NO component/UI tests, NO coverage thresholds or coverage gates, NO new test files in other tasks.
- UI tasks are verified by typecheck + lint + build. The human checks the UI in the browser at the end of each phase.

## Efficiency rules

- Do not re-read files you already know. Do not paste long command output (last ~15 lines or the failing part only). Final report under 10 lines.
- Prefer one commit per task. Keep components under ~200 lines.

Verify (UI tasks): `pnpm typecheck && pnpm lint && pnpm build`
Verify (tasks touching domain/data): `pnpm typecheck && pnpm lint && pnpm test && pnpm build`

## PHASE 1 — close (branch phase-1-domain-data)

- [x] T1.1 legacy tests
- [x] T1.2 schemas tests
- [x] T1.3 marathon tests
- [x] T1.4 stats tests
- [x] T1.5 repositories tests
- [x] T1.6 Backup round-trip test (the ONLY new test in Phase 1). Create `src/data/backup.test.ts` (wherever exportAll/importBackup/importLegacyMvp live), fake-indexeddb, fresh DB per test.
      Cases: (a) export -> wipe -> importBackup gives identical habits/logs and identical derived XP + streaks; (b) importLegacyMvp with one realistic MVP payload
      (bare-string logs + isMarathonRun/isStrengthA flags) writes correct `kind` and returns a report; (c) invalid record or garbage input = no throw, DB unchanged.
      Fix any real bug the test reveals. Verify: `pnpm test`
- [x] T1.7 Close Phase 1. Remove coverage thresholds from vite.config.ts (keep the provider config). Tick Phase 1 in docs/ROADMAP.md. Fix the "Phase 2 first steps" text
      to the real Phase 2 (feature port). Add a line in docs/DECISIONS.md: "Test policy slimmed: tests only for domain logic, import/backup, one offline e2e."
      Verify: `pnpm typecheck && pnpm lint && pnpm test && pnpm build`. Working tree must be clean.
- [x] T1.8 STOP: tell the human "Phase 1 ready to merge". Do not start Phase 2 until told it is merged or to continue from it.

## PHASE 2 — feature port (branch phase-2-feature-port). Reference: legacy/mvp.html for copy, layout and behavior. No tests in this phase.

- [x] T2.1 Foundations. Add deps if missing: vaul, react-hook-form, @hookform/resolvers, lucide-react. Create `src/locales/id.ts` (all UI strings by feature).
      Create `src/components/ui/`: Button, Sheet (vaul, focus trap, Esc), Toast (provider + hook), ProgressRing (SVG), EmptyState.
      Create `src/lib/audio.ts` (WebAudio, lazy init on first user gesture, `complete` + `levelup` sounds, respects the sound setting; no Tone.js) and `src/lib/haptics.ts` (feature-detected).
- [x] T2.2 Header + calendar. Gamification header (avatar, rank title, XP bar "x / 100 XP", quote, level-up toast when level increases) replacing the static header,
      reading XP/level from the domain functions + live data. Weekly calendar strip (Mon–Sun) with selectedDate store (Zustand), per-day completion indicator,
      and the "Kembali ke hari ini" bar when viewing a past date.
- [x] T2.3 Today view. Progress card (ring, "x dari y Selesai", best-streak chip, handles 0 habits). Habit list grouped Pagi/Siang/Malam; habit card with icon/color/name/reminder/
      streak/count-target; primary tap cycles/increments exactly like `handleCardPrimaryTap` in the MVP; overflow menu (done/skipped/missed/reset + edit/delete entry points);
      sound + haptic on completion; level-up check after each change. Empty state "Mulai Lembaran Baru 2027" with "Buat kebiasaan pertama" and
      "Pakai paket reset" (6 habits, idempotent: pressing twice creates no duplicates).
- [x] T2.4 Habit sheet. Create/edit/delete (react-hook-form + zod): template quick-add, name, time of day, reminder time, color, icon, frequency (everyday / custom day chips),
      target + unit. Edit keeps id and history. Delete = two-step confirm (soft-delete, offer archive). FAB opens it.
- [x] T2.5 Stats tab. 13-week heatmap, 30-day completion %, global best streak, per-habit stats, weekly bars (use `src/domain/stats.ts`; today unlogged is not a miss).
- [x] T2.6 Journal tab. Mood selector + note per selected date, save, history list. Keep an unsaved local draft so text isn't lost when switching tabs/dates.
- [x] T2.7 Coach part 1. Sub-tabs, 24-week roadmap grouped by phase with computed date ranges, current-week auto-selection, week detail (sessions, note, totalKm).
- [x] T2.8 Coach part 2. Gates (passed/repeat/downgrade + fallback texts), marathon start date setting, "Sync minggu ini ke tracker" (creates/updates the marathon_run habit with correct run days),
      "Tambah Strength A/B" (idempotent), strength exercise lists, workout timer (start/pause/reset, wall-clock based so it survives tab throttling).
- [x] T2.9 Settings. Nickname, sound toggle, theme (reuse), marathon start date, notification section as a disabled placeholder ("segera hadir"),
      Export JSON (download), Import from MVP (paste JSON or choose file -> preview counts -> merge/replace -> confirm -> result report) using `importLegacyMvp`/`importBackup`,
      danger zone "Reset semua data" (two-step confirm). Document the import steps in docs/MIGRATION.md.
- [x] T2.10 Parity checklist. Write `docs/PARITY.md`: table MVP feature -> status (done / changed / missing) -> notes, based on reading the code, plus a "Manual check" list for the human
      (create habit, check in, reload, level up, journal, coach sync, import MVP JSON, theme/sound). Tick Phase 2 in ROADMAP.md.
      Verify: `pnpm typecheck && pnpm lint && pnpm test && pnpm build`
- [x] T2.11 STOP: tell the human "Phase 2 ready to merge". Do not start Phase 3 until told.

## PHASE 3 — PWA + first deploy (branch phase-3-pwa-deploy)

- [ ] T3.1 PWA core. vite-plugin-pwa with `strategies: 'injectManifest'`, `src/sw.ts` (Workbox precacheAndRoute, cleanupOutdatedCaches, navigation fallback), `registerType: 'prompt'`.
      Manifest: name "LevelUp 2027", short_name "LevelUp", lang id, standalone, start_url /today, theme/background #0B0F19, shortcuts Today + "Tambah kebiasaan".
      Icons via @vite-pwa/assets-generator from one source SVG (rocket/arrow on indigo->purple gradient): 64/192/512, maskable, apple-touch-icon, favicon. Commit source + output.
      Verify: `pnpm build` produces sw + manifest.
- [ ] T3.2 PWA UX. `useRegisterSW` -> toast "Versi baru tersedia — Muat ulang" (never reload while a sheet/form has unsaved input) + one-time "Siap dipakai offline".
      Settings: install button via `beforeinstallprompt` + dismissible iOS "Add to Home Screen" card. `viewport-fit=cover` + env(safe-area-inset-*) on header, bottom nav, FAB.
      Small non-blocking offline indicator. Confirm zoom is NOT disabled.
- [ ] T3.3 Deploy config. vercel.json: SPA rewrite, `/sw.js` + manifest no-cache, immutable hashed assets, security headers, first CSP
      (default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; worker-src 'self'; manifest-src 'self'; connect-src 'self').
      Lazy-load routes (Coach, Stats, Journal). Report initial JS gzip size (target < 200 KB).
- [x] T3.4 The ONE e2e (the only Phase 3 test). Playwright against `pnpm build && pnpm preview`: load -> create a habit -> go offline -> reload -> check in -> reload -> still persisted.
      Verify: `pnpm test:e2e`
- [x] T3.5 README: "Deploy to Vercel" (Vite preset, build command, output dir) and "Install on phone". Tick Phase 3 in ROADMAP.md.
      Verify: `pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm test:e2e`
- [x] T3.6 STOP: tell the human "Phase 3 ready: push, open PR, connect Vercel". Do not start Phase 4.

## PHASE 5 — single-user login + full two-way sync (branch phase-5-sync, from main)

Context: one user (the owner), one Supabase project, accounts are created manually in the dashboard, sign-ups are disabled.
Local Dexie stays the UI source of truth; Supabase is a synced replica. The app must keep working fully offline and in "Mulai tanpa akun" local-only mode.
Hard rules for this phase: never connect to the remote database, never ask for or write passwords/connection strings; schema changes = new migration files only
(the human applies them with `npx supabase db push`). Never edit applied migrations.
Verify (default): `pnpm typecheck && pnpm lint && pnpm test && pnpm build`

- [ ] T5.0 Preflight + field map. (a) If the `habit_logs` status enum lacks `none`, add a NEW migration (`alter type ... add value 'none'`) and tell the human to run `npx supabase db push`
      and `npx supabase gen types typescript --project-id <ref> > src/types/database.types.ts`; do not regenerate types yourself. (b) Write `docs/SYNC_MAP.md`: for each synced table
      (profiles/settings, habits, habit_logs, journal_entries, gate_results) map Dexie fields <-> Postgres columns (camelCase <-> snake_case, types, nullability, unique keys),
      and list every mismatch (fields that exist on one side only). Fix mismatches with new migrations or client-side mapping, whichever is smaller. No code beyond that.
- [ ] T5.1 Login simplification. Replace the auth UI with a single email + password sign-in form (supabase.auth.signInWithPassword). Remove Google OAuth, OTP and sign-up UI.
      Keep "Mulai tanpa akun". Session persists (supabase-js default). Settings account section: signed-in email, "Keluar", and keep the account-deletion entry hidden/removed (single user).
      Map auth errors to friendly Indonesian messages in `src/locales/id.ts`. Pin `connect-src` in vercel.json to `'self' https://<project-ref>.supabase.co`
      (take the ref from VITE_SUPABASE_URL in .env.example/.env.local names only; do not print values).
- [ ] T5.2 Sync core (pure) + the ONE test file. In `src/lib/sync/`: `mapping.ts` (Dexie record <-> Supabase row per table), `merge.ts` (last-write-wins by `updatedAt`; tie -> remote wins;
      soft delete is just a newer record with deletedAt), `outboxCoalesce.ts` (collapse multiple pending ops for one record into the latest). No React/Dexie/Supabase imports in these.
      Create `src/lib/sync/sync.test.ts` with three small groups only: LWW merge (newer local, newer remote, tie, delete vs edit), mapping round-trip (record -> row -> record identical,
      incl. a log with status 'none'), outbox coalescing. No other tests.
- [ ] T5.3 Outbox wiring. Every repository write in `src/data` enqueues an outbox op ({id, table, recordId, op, payload, createdAt, attempts, lastError}) in the SAME Dexie transaction
      as the write, using outboxCoalesce. Import/replace/reset flows must enqueue correctly too (a replace/reset = deletes of old records + upserts of new). No UI changes.
- [ ] T5.4 Push engine (upload). `src/lib/sync/push.ts`: take pending ops, batch per table in FK-safe order (habits before habit_logs), upsert by id with `onConflict`, soft deletes as updates,
      remove from outbox on success; failures increment attempts with exponential backoff + jitter; classify errors: network -> retry later, auth expired -> pause and set status "needs-login",
      4xx validation -> quarantine the op (keep it in the outbox with lastError, don't retry forever). Requires a signed-in session; otherwise no-op.
- [ ] T5.5 Pull engine (download). `src/lib/sync/pull.ts`: per table fetch rows with `updated_at > lastPulledAt - small overlap`, in pages; merge into Dexie via merge.ts; apply soft deletes;
      never overwrite a local record that has a newer pending outbox op; store lastPulledAt per table in a Dexie meta table. Initial pull with no lastPulledAt fetches everything.
- [ ] T5.6 Engine runner + status UI. `src/lib/sync/engine.ts`: single-flight (navigator.locks when available, else an in-memory flag), run pull then push (or push then pull, keep it consistent and documented);
      triggers: after each mutation (debounced ~1s), on `online`, on `visibilitychange` -> visible, on app start, every 5 minutes while visible. Never block the UI; never lose outbox items.
      Zustand status store: offline / syncing / synced / error / needs-login. Replace the static "Tersimpan lokal" header badge with the real status (tap on error = retry).
      Settings: "Terakhir sinkron: <waktu>" and a manual "Sinkronkan sekarang" button. Local-only users keep seeing "Tersimpan lokal" and the engine stays off.
- [ ] T5.7 First sign-in adoption + sign-out. On first successful sign-in on a device: automatically download a backup JSON of local data first (use exportAll), then
      (a) cloud empty + local has data -> upload everything; (b) cloud has data + local empty -> download everything; (c) both have data -> merge by id with LWW, show a short summary
      ("X lokal, Y dari akun, Z digabung") before applying. Sign-out keeps the local copy, detaches sync (engine off, outbox kept), and signing in again resumes.
      Signing in as a DIFFERENT account than the one the local data was synced with must ask: "Simpan terpisah / Hapus data lokal" (default: no silent overwrite).
- [ ] T5.8 Docs + manual QA. Update docs/ARCHITECTURE.md: sync sequence (mermaid), conflict policy and known limits (clock skew between devices, large first sync), retry/backoff table, how to debug.
      Write `docs/SYNC_QA.md`, a manual checklist for the human with TWO devices (phone + laptop): create/edit/delete on each, offline edits then reconnect, same day logged on both,
      sign out/in, adoption cases (a)(b)(c), import MVP JSON then sync. Tick Phase 5 in ROADMAP.md.
      Verify: `pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm test:e2e`
- [ ] T5.9 STOP: tell the human "Phase 5 ready: apply any pending migration, run SYNC_QA.md, push, PR". Do not start Phase 6.
