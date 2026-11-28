# Decisions

This file records MVP defects, ambiguities, and risky behaviors found while
reading `legacy/mvp.html`, plus the resolution we will implement. Items marked
**parity** intentionally keep the MVP behavior; items marked **fix** are
documented deviations that improve correctness or accessibility.

## Summary

| ID   | Finding                                                                                                                                                                        | Resolution                                                                                                                                                                                                                                                                                                                                                      | Phase |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| D-01 | `legacy/AGENTS.md` was empty; the brief referenced an `AGENTS.md` contract                                                                                                     | Reconstructed `AGENTS.md` at repo root from the brief + MVP behavior; treat it as the contract                                                                                                                                                                                                                                                                  | 0     |
| D-02 | No schema version; corrupt `localStorage` is silently replaced with empty state                                                                                                | Dexie schema versioning + zod validation; back up corrupt payloads before any overwrite and show a recovery path                                                                                                                                                                                                                                                | 1     |
| D-03 | Date keys are local, but plan/week math uses millisecond subtraction and hardcoded date strings                                                                                | Pure local date module; calendar-component arithmetic; derive week/race ranges from `marathonStartDate`                                                                                                                                                                                                                                                         | 1     |
| D-04 | Device timezone is implicit; default is only the browser's                                                                                                                     | Profile `timezone` default `Asia/Jakarta`; all date keys computed in that zone                                                                                                                                                                                                                                                                                  | 1     |
| D-05 | Deleting a habit deletes its logs and recomputes XP; level can go down                                                                                                         | Keep parity for now, use soft-delete/tombstone for sync, warn in the delete confirmation, and revisit an XP ledger                                                                                                                                                                                                                                              | 1/2   |
| D-06 | XP counts `done` logs on days the habit is no longer scheduled; extra logs can block a perfect day                                                                             | Count only habits scheduled on that date; protect with tests                                                                                                                                                                                                                                                                                                    | 1     |
| D-07 | Editing a habit's weekdays retroactively changes past streaks and XP                                                                                                           | Accept documented retroactive behavior in MVP parity; consider schedule versions only if users report it                                                                                                                                                                                                                                                        | 1     |
| D-08 | Streak scan is capped at 730 days                                                                                                                                              | Remove the cap; walk until `createdAt` (with a safety bound)                                                                                                                                                                                                                                                                                                    | 1     |
| D-09 | `getComputedMarathonWeek` uses `Math.floor((today - start) / 86400000)`; DST/fractional days can be off                                                                        | Calendar-day difference in the profile timezone; race date = start + 167 days                                                                                                                                                                                                                                                                                   | 1     |
| D-10 | Plan `dates` strings are hardcoded for the 2026-11-30 start                                                                                                                    | Compute week ranges from the chosen start date; keep the strings only as legacy import data                                                                                                                                                                                                                                                                     | 1     |
| D-11 | `syncWeekHabitsToTracker` updates only the first flagged habit, overwrites custom days, and uses a display-name title                                                          | One canonical `kind: marathon_run` habit; stable id; update name/days/target intentionally; never duplicate                                                                                                                                                                                                                                                     | 2     |
| D-12 | `applyResetPack` deduplicates by lowercased name only                                                                                                                          | Add stable `templateId` for the six reset habits; dedupe by template id                                                                                                                                                                                                                                                                                         | 1/2   |
| D-13 | Reminder `setInterval` only runs while the tab is open; dedupe is memory-only; notifications are page-scoped                                                                   | Replace with Web Push + server scheduler in Phase 6; local-only builds show in-app reminders only                                                                                                                                                                                                                                                               | 6     |
| D-14 | Reminder time is unvalidated free text                                                                                                                                         | Validate `HH:mm` in the profile timezone; reject invalid values in the habit sheet                                                                                                                                                                                                                                                                              | 2     |
| D-15 | `localStorage` failures only change a badge; data may be lost silently                                                                                                         | IndexedDB + outbox, storage-persistence request, explicit save errors, and export before destructive actions                                                                                                                                                                                                                                                    | 1/2   |
| D-16 | Two tabs can overwrite each other (last `localStorage` write wins)                                                                                                             | Dexie transactions + `BroadcastChannel`/storage events; sync outbox is the write path                                                                                                                                                                                                                                                                           | 1/5   |
| D-17 | Habit ids are interpolated into inline `onclick` strings; imported ids can break out / XSS                                                                                     | React rendering, no inline handlers, zod-validated ids (`crypto.randomUUID()` for new rows)                                                                                                                                                                                                                                                                     | 2     |
| D-18 | Journal drafts are overwritten whenever any other action calls `renderAll()`                                                                                                   | Keep draft state outside the saved entry; save on blur/explicit button; never clobber unsaved input                                                                                                                                                                                                                                                             | 2     |
| D-19 | Journal requires a non-empty note and has no delete action                                                                                                                     | Preserve "note required" parity for saving; add delete/clear with confirmation; allow editing an existing entry                                                                                                                                                                                                                                                 | 2     |
| D-20 | Stats/heatmap count today as a miss before the day is over                                                                                                                     | Show today as "in progress" and exclude it from completion denominators until logged/closed; document the deviation                                                                                                                                                                                                                                             | 2     |
| D-21 | Weekly calendar only exposes the current Monday–Sunday; older dates cannot be reached                                                                                          | Keep current week as default; add previous/next week navigation (documented enhancement)                                                                                                                                                                                                                                                                        | 2     |
| D-22 | Viewport locks zoom (`maximum-scale=1`, `user-scalable=no`); no safe-area support                                                                                              | Remove zoom lock; `viewport-fit=cover`; `env(safe-area-inset-*)` padding                                                                                                                                                                                                                                                                                        | 0/3   |
| D-23 | Modals are `div`s without focus trap, Escape, scroll lock, or focus return                                                                                                     | Build an accessible sheet/dialog primitive (focus trap, Escape, labelled title, restore focus)                                                                                                                                                                                                                                                                  | 2     |
| D-24 | Tailwind, Lucide, and Tone.js load from CDNs; offline/PWA impossible                                                                                                           | Bundle everything; self-host fonts; implement WebAudio sounds without Tone.js                                                                                                                                                                                                                                                                                   | 0–2   |
| D-25 | Theme is stored inside domain state and applied after render (flash)                                                                                                           | Separate `levelup.theme` key; pre-hydration inline script; dynamic `theme-color`                                                                                                                                                                                                                                                                                | 0     |
| D-26 | Reset-all keeps sound/theme but does not clear reminder memory or drafts                                                                                                       | Clear all runtime state; keep only explicit preferences; confirm twice                                                                                                                                                                                                                                                                                          | 2     |
| D-27 | No export/import; localStorage is origin-bound, so the new domain cannot read MVP data                                                                                         | Console snippet in `docs/MIGRATION.md`; Settings import with zod + mapping; JSON export                                                                                                                                                                                                                                                                         | 2     |
| D-28 | Legacy bare-string logs and `isMarathonRun/isStrengthA/isStrengthB` flags have no canonical model                                                                              | Map strings to `{status, count: target}`; flags to `kind` (`marathon_run`, `strength_a`, `strength_b`); precedence documented                                                                                                                                                                                                                                   | 2     |
| D-29 | Workout timer uses `setInterval` decrement; background throttling causes drift                                                                                                 | Store an `endsAt` timestamp and derive remaining time from the clock; pause/resume/reset                                                                                                                                                                                                                                                                        | 2     |
| D-30 | Coach phase accordion slices are hardcoded; phase labels duplicated                                                                                                            | Derive phase groups from typed plan data; single source of truth                                                                                                                                                                                                                                                                                                | 1     |
| D-31 | Gate statuses have no timestamp/note and can be toggled off accidentally                                                                                                       | Typed enum + `updatedAt`; keep toggle-to-clear but require an explicit second tap? (decide in UI review)                                                                                                                                                                                                                                                        | 1/2   |
| D-32 | Start date accepts any value; no "plan finished" state after week 24                                                                                                           | Validate ISO date; clamp active week but show a finished/celebration state after the race                                                                                                                                                                                                                                                                       | 1/2   |
| D-33 | App does not roll over at midnight while open; "today" can be stale                                                                                                            | Recompute today on visibility change and at local midnight; reset selected day if it was "today"                                                                                                                                                                                                                                                                | 2     |
| D-34 | No storage persistence request; iOS may evict IndexedDB                                                                                                                        | Call `navigator.storage.persist()` and surface the state in Settings                                                                                                                                                                                                                                                                                            | 3     |
| D-35 | No CSP; inline scripts/handlers make one impossible                                                                                                                            | React removes inline handlers; add a tuned CSP in Phase 7                                                                                                                                                                                                                                                                                                       | 7     |
| D-36 | No error boundaries or recovery UI                                                                                                                                             | Route-level error boundaries, import/export safety net, and a "safe mode" read-only view                                                                                                                                                                                                                                                                        | 7     |
| D-37 | Per-task coverage verify runs one test file, which also reports its transitive imports at partial coverage — upfront thresholds on those files fail regardless of test quality | `src/test/coverageGate.ts` (unit-tested) scopes per-file thresholds to the test files named on the CLI: single-file verifies enforce the file they cover, unfiltered runs enforce every entry. No `coverage.include` glob (vitest 5 reports only imported files). Entries are added as each task's tests land and never lowered or removed; T1.8 closes the set | 1     |

## Detailed notes

### D-02 — Corrupt local state

`loadState()` catches a JSON parse error and leaves `appState` empty. The next
`saveState()` overwrites the bad blob, destroying the only copy. The new app
will version the Dexie database, validate imported payloads, and copy any
unreadable legacy blob to `levelup2027.v1.corrupt.<timestamp>` before showing a
recovery screen. No automatic overwrite is allowed until the user chooses.

### D-05 — XP and deletion

The MVP derives XP from the current habit list. Deleting a habit also deletes
its logs (`handleDeleteHabitConfirm`) and recalculates, so XP and level can
drop. That is destructive but it is the behavior the user knows. Phase 1/2 will
match it while using a soft-delete tombstone for sync. The delete confirmation
will state that historical XP will be removed. If historical integrity becomes
a requirement, introduce an append-only `xp_events` ledger in a later phase and
migrate the derived total once.

### D-06 — Perfect-day overcount

`recalculateXPAndLevel` increments `doneTotal` for every `done` log in a date
bucket, even if the habit is not scheduled that date (for example after a
schedule edit). It also compares `dayDoneCount` to the scheduled count, so extra
logs can suppress the perfect-day bonus. The port will count only scheduled
habits per date. Tests will pin this behavior.

### D-03/D-09/D-10 — Dates and the plan

The MVP usually avoids UTC because `formatDateKey` uses local getters, but it
subtracts Date objects for plan weeks and displays hardcoded `dates` strings.
Both break if the start date changes or if the device observes DST. The new
domain uses a calendar-day helper (`daysBetween`) based on date components and
derives every week range from `marathonStartDate`. `MARATHON_PLAN_24W.dates` is
kept only for display fallback/import, never for logic.

### D-13 — Reminders

The MVP watcher is a 20-second `setInterval`. It cannot fire when the tab is
closed, is throttled in background tabs, and loses `remindedToday` on reload.
Web Push is the only way to meet "reminder arrives with app closed". Until Phase
6, the app will not pretend notifications are reliable; Settings will explain
that reminders require an installed PWA and push permission. The `setInterval`
watcher is removed, not ported.

### D-17 — Imported ids and XSS

Most text is escaped, but habit ids are inserted into `onclick="...('${id}')"`.
Generated ids are safe today; imported JSON is not. React removes the inline
handler class of bug, and zod will require ids matching a safe UUID/legacy
pattern. Unknown ids get remapped with a report.

### D-20 — Today in statistics

The MVP's 30-day rate and heatmap treat an unlogged today as 0%, even at 08:00.
That conflicts with the streak rule ("today unlogged does not break"). This is a
deliberate UX fix: today renders as in-progress and is excluded from the rate
until it is complete or the local day ends. If strict parity is required, this
is the first row to revert.

### D-21 — Past-date navigation

The weekly strip is always the current week and future days are disabled, so a
user cannot backfill a missed check-in from last week. The port keeps the
current-week default but adds week arrows. That is an enhancement, not a change
to streak/XP semantics.

### D-27/D-28 — Migration

`localStorage` is origin-bound. The old app on its old origin must export the
value; the new app cannot read it. `docs/MIGRATION.md` contains the one-line
console snippet. The Settings import will accept pasted or uploaded JSON,
validate with zod, show a preview/report, and only then commit in one Dexie
transaction. Mapping rules:

| Legacy shape                         | New shape                                                           |
| ------------------------------------ | ------------------------------------------------------------------- |
| `logs[date][habitId] = "done"`       | `{ status: "done", count: habit.target }`                           |
| `logs[date][habitId] = "skipped"`    | `{ status: "skipped", count: 0 }`                                   |
| `isMarathonRun: true`                | `kind: "marathon_run"`                                              |
| `isStrengthA: true`                  | `kind: "strength_a"`                                                |
| `isStrengthB: true`                  | `kind: "strength_b"`                                                |
| multiple flags                       | `marathon_run` > `strength_a` > `strength_b` (report the collision) |
| missing `days` / invalid `createdAt` | reject the habit with a row-level error; never silently schedule    |

### D-35 — CSP

The MVP cannot use a strict CSP because of the Tailwind CDN, inline styles, and
inline handlers. The React port eliminates inline handlers. Phase 7 adds a CSP
that allows only self-hosted assets and the Supabase/Edge origins, with
`connect-src` limited to the configured project.

### D-37 — Coverage gate scoping in Phase 1

The Phase 1 queue verifies each test task with a single-file run, e.g.
`pnpm vitest run src/domain/legacy.test.ts --coverage`. Vitest evaluates a
per-file threshold against every file in the coverage report, and a file is in
the report whenever anything imported it — so a single-file run also reports
its transitive imports at partial coverage. An upfront threshold on those files
fails no matter how good the tests under test are. (With the inherited
`coverage.include` glob the report even contained never-imported files at 0%.)

Resolution, in three parts:

1. No `coverage.include` glob — vitest 5 then reports only files imported by
   the executed tests.
2. Per-file thresholds are computed by a small, unit-tested gate helper
   (`src/test/coverageGate.ts`) that scopes the gate to the test files named on
   the command line: a single-file verify enforces exactly the file it covers,
   and a run without filters — the T1.8 gate, `pnpm test -- --coverage` —
   enforces every entry. Parsing errs toward enforcing more: option values are
   never read as filters, and filters that select no gated test file leave the
   whole gate in place.
3. Entries are added as each task's tests land and are only ever added or
   raised, never lowered or removed. Where a file already clears 90% branches,
   the branch threshold is set to 90 (legacy.ts: 94.9%, schemas.ts: 100%). The
   T1.8 global run is the real Phase 1 gate: it must confirm every Phase 1
   file has an entry and appears in the coverage report.

Superseded: gate removed per slim test policy (2026-11-27). `src/test/coverageGate.ts` and the
threshold wiring in `vite.config.ts` are deleted; the coverage provider config stays but no
thresholds are enforced. Tests exist where the queue asks for them, and the human verifies UI work
in the browser.

Test policy slimmed (2026-11-27): tests only for domain logic, import/backup, one offline e2e.
No component/UI tests, no coverage thresholds or gates; UI work is verified by
`pnpm typecheck && pnpm lint && pnpm build` and a manual browser check by the human at the end of
each phase. See the "Test policy (strict)" section in docs/TASKS.md.

| D-38 | Counter habits need partial progress to survive reload; Phase 1 schema had no stored "in-progress" state | `LOG_STATUSES` gains `none` as a stored status: counter increments write `{status:'none', count:n}` rows exactly like the MVP; an absent row still normalizes to `{status:'none', count:0}`. XP/streak treat stored `none` like a missing log | 2 |

| D-39 | No Docker/CLI in the dev sandbox, so migrations/types/tests must run against the remote project | `postgres` (podsager) devDep + `pnpm db:sql` runner; remote access goes through the IPv4 session pooler (`aws-0-<region>.pooler.supabase.com:5432`, user `postgres.<ref>`, session mode keeps SET ROLE working for the RLS tests). Connection credentials live only in gitignored `.env.local` | 4 |
