# Task Queue

Rules: work top to bottom. A task is done only when its Verify command passes and the work is committed.
Branches: Phase 1 -> `phase-1-domain-data`, Phase 2 -> `phase-2-feature-port`, Phase 3 -> `phase-3-pwa-deploy`.
Before starting a phase, make sure the previous phase branch is merged or branch from it (check `git branch`).
Global verify (run at the end of every task): `pnpm typecheck && pnpm lint && pnpm test && pnpm build`

## PHASE 1 — close the gaps (branch phase-1-domain-data)

- [x] T1.1 Tests: `src/domain/legacy.ts`. Create `legacy.test.ts`. Cover: full realistic MVP payload; bare-string logs -> {status,count=target};
      flags -> kind with precedence marathon_run > strength_a > strength_b; no flags -> custom; missing/invalid fields; unknown extra fields;
      null/undefined/number/array/{}/garbage string/truncated JSON; defaults for theme/sound/nickname/marathonStartDate; unknown gateStatuses.
      Must never throw.
      Verify: `pnpm vitest run src/domain/legacy.test.ts --coverage`
- [x] T1.2 Tests: `src/domain/schemas.ts`. Create `schemas.test.ts`. Each schema (habit, habitLog, journalEntry, profileSettings, gateResult, backupFile, legacyState): >=1 valid case + several invalid (bad uuid, target 0, days outside 0..6, bad date format, bad enum, negative count).
      Verify: `pnpm vitest run src/domain/schemas.test.ts --coverage`
- [ ] T1.3 Tests: `src/domain/marathon.ts`. Create `marathon.test.ts`. Default start 2026-11-30: week 1 = 30 Nov–6 Des, week 24 ends 16 Mei 2027;
      custom start shifts all ranges; each range = 7 days; year-boundary week (week 5 = 28 Des–3 Jan); current-week detection before/during/after plan;
      run days (<=8 -> [2,4,0], >8 -> [2,4,6,0]); Strength A Wed 17:30, B Fri 17:30; 24 weeks, 4 phases, 3 gates (8/16/21).
      Verify: `pnpm vitest run src/domain/marathon.test.ts --coverage`
- [ ] T1.4 Tests: `src/domain/stats.ts`. Create `stats.test.ts`. Heatmap (13 Monday-first columns, future days empty, today unlogged = in progress not a miss,
      before createdOn, archived habits, no habits); completion rate (30-day window, today excluded until complete, skipped handling, zero scheduled);
      per-habit stats; weekly bars.
      Verify: `pnpm vitest run src/domain/stats.test.ts --coverage`
- [ ] T1.5 Tests: `src/data/repositories.ts`. Create `repositories.test.ts` (fake-indexeddb, fresh DB per test). CRUD + archive/unarchive + soft-delete/restore
      for habits/logs/journals/gates; updatedAt bumps on every write; uuid ids; upsert same (habit,date) log doesn't duplicate; list excludes deleted;
      settings defaults.
      Verify: `pnpm vitest run src/data/repositories.test.ts`
- [ ] T1.6 Tests: backup/import/export (wherever exportAll/importBackup/importLegacyMvp live). Create `backup.test.ts`.
      exportAll validates against backupFileSchema; replace vs merge; round-trip export->wipe->import gives identical derived XP and streaks;
      invalid record => full rollback (DB unchanged); importLegacyMvp with realistic payload returns report (counts/skipped/warnings) and writes `kind`;
      garbage input => failed report, no throw, no partial writes.
      Verify: `pnpm vitest run src/data --coverage`
- [ ] T1.7 Tests: `src/data/db.ts` schema (tables exist incl. empty `outbox`). Create `db.test.ts`. Hooks (`hooks.ts`): light renderHook tests, or exclude from
      the threshold with a justification in docs/DECISIONS.md.
      Verify: `pnpm vitest run src/data`
- [ ] T1.8 Coverage gate. Run `pnpm test -- --coverage`. Any file in src/domain or src/lib/date.ts under 90% (stmts/branches/funcs/lines): add tests.
      Never lower thresholds or add excludes to hide gaps. Confirm AGENTS.md cases are tested (archived logs count, perfect day needs >=1 scheduled habit,
      skipped neutral, today unlogged, created mid-week, stops at createdOn, XP 99/100/199/200, ranks at 1/2/4/6/10).
      Tick Phase 1 in docs/ROADMAP.md. Fix the "Phase 2 first steps" text to the real Phase 2.
      Verify: global verify + `pnpm test -- --coverage` passes thresholds
- [ ] T1.9 Merge prep. Make sure the working tree is clean. STOP and tell the human: "Phase 1 ready to merge". Do not start Phase 2 until the human says the branch is merged
      or tells you to continue from it.

## PHASE 2 — feature port (branch phase-2-feature-port). Reference: legacy/mvp.html for copy, layout and behavior.

- [ ] T2.1 Foundations. Add deps: vaul, react-hook-form, @hookform/resolvers, lucide-react (only if missing). Create `src/locales/id.ts` (all UI strings, grouped by feature)
      and `src/components/ui/`: Button, Sheet (vaul, focus trap, Esc), Toast (+ provider/hook), ProgressRing (SVG), EmptyState. Component tests for Sheet and Toast.
      Verify: global verify
- [ ] T2.2 `src/lib/audio.ts` (WebAudio; lazy init on first user gesture; `complete` and `levelup` sounds; respects sound setting) and `src/lib/haptics.ts`
      (feature-detected). No Tone.js. Unit tests with mocked AudioContext.
      Verify: `pnpm vitest run src/lib`
- [ ] T2.3 Gamification header: avatar, rank title, XP bar "x / 100 XP", quote, level-up toast when level increases. Reads XP/level from the domain functions + live data.
      Replace the static header from Phase 0. Test: renders ranks for sample XP; level-up fires once.
      Verify: global verify
- [ ] T2.4 Weekly calendar strip (Mon–Sun) + selectedDate store (Zustand) + "Kembali ke hari ini" bar for past dates. Day shows completion indicator. Tests.
      Verify: global verify
- [ ] T2.5 Today: progress card (ring, "x dari y Selesai", subtitle, best streak chip). Handles 0 habits. Reads scheduled habits for the selected date. Tests.
      Verify: global verify
- [ ] T2.6 Today: habit list grouped Pagi/Siang/Malam; habit card with icon/color/name/reminder time/streak/count-target; primary tap cycles/increments exactly like
      `handleCardPrimaryTap`; overflow menu with done/skipped/missed/reset status + edit/delete entry points; plays sound/haptic; level-up check after each change.
      Component tests for the check-in cycle.
      Verify: global verify
- [ ] T2.7 Habit create/edit/delete sheet (react-hook-form + zod): templates quick-add, name, time of day, reminder time, color, icon, frequency everyday/custom day chips,
      target + unit; edit keeps id/history; delete is two-step confirm (soft-delete; offer archive too). FAB opens the sheet. Tests incl. validation.
      Verify: global verify
- [ ] T2.8 Empty state ("Mulai Lembaran Baru 2027") with "Buat kebiasaan pertama" and "Pakai paket reset" (6 habits, idempotent: no duplicates if pressed twice). Tests.
      Verify: global verify
- [ ] T2.9 Stats tab: 13-week heatmap, 30-day completion %, global best streak, per-habit stats, weekly bars; follows "today unlogged is not a miss". Tests for rendering with sample data.
      Verify: global verify
- [ ] T2.10 Journal tab: mood selector + note per selected date, save, history list. Do not lose unsaved text when switching tabs/dates (local draft). Tests.
      Verify: global verify
- [ ] T2.11 Coach part 1: sub-tabs, 24-week roadmap grouped by phase with computed date ranges, current-week auto-selection, week detail with sessions + note + totalKm. Tests.
      Verify: global verify
- [ ] T2.12 Coach part 2: gates (passed/repeat/downgrade + fallback texts), marathon start date setting, "Sync minggu ini ke tracker" (creates/updates the marathon_run habit with correct run days),
      "Tambah Strength A/B" (idempotent), strength exercise lists, workout timer (start/pause/reset, wall-clock based). Tests for sync + idempotency.
      Verify: global verify
- [ ] T2.13 Settings: nickname, sound toggle, theme (already exists: reuse), marathon start date link, notification section as a disabled placeholder ("segera hadir"), danger zone
      "Reset semua data" (two-step confirm). Tests.
      Verify: global verify
- [ ] T2.14 Settings data section: Export JSON (download), Import from MVP (paste JSON or choose file -> preview counts -> choose merge/replace -> confirm -> result report) using
      `importLegacyMvp`/`importBackup`. Document usage in docs/MIGRATION.md. Tests with fixtures.
      Verify: global verify
- [ ] T2.15 Playwright e2e: create habit -> check in -> reload -> persists; import legacy fixture; coach sync week to tracker. Then write `docs/PARITY.md`: table MVP feature -> status -> deviations.
      Tick Phase 2 in ROADMAP.md.
      Verify: `pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm test:e2e`
- [ ] T2.16 STOP: tell the human "Phase 2 ready to merge". Do not start Phase 3 until told.

## PHASE 3 — PWA hardening + first deploy (branch phase-3-pwa-deploy)

- [ ] T3.1 vite-plugin-pwa with `strategies: 'injectManifest'`, `src/sw.ts` (Workbox precacheAndRoute, cleanupOutdatedCaches, navigation fallback), `registerType: 'prompt'`,
      devOptions to test locally. Verify: `pnpm build` produces sw + manifest; `pnpm preview` serves them.
- [ ] T3.2 Manifest (name "LevelUp 2027", short_name "LevelUp", lang id, standalone, start_url /today, theme/background #0B0F19, shortcuts Today + "Tambah kebiasaan")
      and icons via @vite-pwa/assets-generator from one source SVG (rocket/arrow on indigo->purple gradient): 64/192/512, maskable, apple-touch-icon, favicon. Commit source + output.
- [ ] T3.3 Update UX: `useRegisterSW` -> toast "Versi baru tersedia — Muat ulang" with a button (never reload while a sheet/form has unsaved input) and a one-time "Siap dipakai offline".
      Install UX in Settings: `beforeinstallprompt` button (Android/desktop) + iOS "Add to Home Screen" instruction card (dismissible).
- [ ] T3.4 Safe areas: `viewport-fit=cover`, env(safe-area-inset-*) on header, bottom nav, FAB. Offline indicator (small, non-blocking). Confirm zoom is NOT disabled.
- [ ] T3.5 Playwright offline test against `pnpm build && pnpm preview`: load -> setOffline(true) -> reload -> check in -> reload -> still persisted; manifest valid; SW registered.
- [ ] T3.6 vercel.json: SPA rewrite, `/sw.js` + manifest no-cache, immutable hashed assets, security headers, first CSP (default-src 'self'; style-src 'self' 'unsafe-inline';
      img-src 'self' data:; worker-src 'self'; manifest-src 'self'; connect-src 'self'). Lazy-load routes (Coach, Stats, Journal). Report bundle size; target initial JS < 200 KB gzip.
- [ ] T3.7 README: "Deploy to Vercel" (Vite preset, build command, output dir) and "Install on phone". Tick Phase 3 in ROADMAP.md.
      Verify: `pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm test:e2e`
- [ ] T3.8 STOP: tell the human "Phase 3 ready: push, open PR, connect Vercel". Do not start Phase 4.
