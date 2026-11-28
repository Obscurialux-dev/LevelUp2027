# PARITY — LevelUp 2027 vs `legacy/mvp.html`

Status per Phase 2 feature port (branch `phase-2-feature-port`). Copy, layout,
colors and interactions follow the MVP unless a DECISIONS.md entry says
otherwise (referenced as D-xx).

## Feature checklist

| MVP feature                                                                   | Status            | Notes / deviations                                                                                      |
| ----------------------------------------------------------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------- |
| Header: greeting (Pagi/Siang/Sore/Malam + nickname)                           | ✅ done           | Falls back to "Bangkit & Fokus!" before a profile exists                                                |
| Header: storage badge "Tersimpan lokal"                                       | ⏳ placeholder    | Static badge; real sync status lands in Phase 5 (outbox engine)                                         |
| Header: theme toggle + settings button                                        | ✅ done           | Same 44px targets and labels                                                                            |
| Gamification card (avatar, "Lv.N • Rank", "x / 100 XP", quote)                | ✅ done           | XP derived live from `calculateXp` (Phase 1 domain), not stored state                                   |
| Level-up celebration (sound + haptic + toast)                                 | ✅ done           | Fires exactly once per level increase; watch component test                                             |
| Weekly calendar strip (Sen–Min, done/partial dots, future disabled)           | ✅ done           | + prev/next week arrows and past-week viewing (D-21 enhancement)                                        |
| "Kembali ke hari ini" bar                                                     | ✅ done           | Also shown when viewing a past week                                                                     |
| Progress ring card ("x dari y Selesai", subtitle ladder, best streak chip)    | ✅ done           | Percent excludes skipped from the denominator (MVP formula)                                             |
| Habit groups 🌅 Pagi / ☀️ Siang / 🌙 Malam with per-group counters            | ✅ done           |                                                                                                         |
| Habit card (icon, color, name, ⏰ reminder, 🔥 streak, counter/status badges) | ✅ done           | Streak walks back from today, MVP-compatible                                                            |
| `handleCardPrimaryTap` (toggle / counter increment / complete / undo)         | ✅ done           | Same sounds (complete/tap/undo), haptics and toast copy                                                 |
| Partial counter progress                                                      | ✅ done (changed) | Persisted as `{status:'none', count:n}` rows (D-38); MVP stored the same shape in localStorage          |
| ⋯ status menu                                                                 | ✅ changed        | MVP: Done/Skip/Missed/Edit. Port: Done/Skip/Missed/**Reset** + Edit (brief asked for an explicit Reset) |
| Empty state "Mulai Lembaran Baru 2027" + "Buat kebiasaan pertama"             | ✅ done           |                                                                                                         |
| "Pakai paket reset" (6 habits)                                                | ✅ changed        | Dedupe by stable `templateId` (D-12) instead of lowercase name                                          |
| Rest-day box ("Hari Istirahat / Tidak Ada Jadwal")                            | ✅ done           |                                                                                                         |
| FAB "Tambah Kebiasaan Baru"                                                   | ✅ done           |                                                                                                         |
| Habit modal: instant templates (6 quick-add chips)                            | ✅ done           | Same names, reminders, colors, icons, targets                                                           |
| Habit form: name, frequency (everyday/custom chips), reminder, kelompok waktu | ✅ done           | react-hook-form + zod; same validation messages                                                         |
| Habit form: target + unit, 6 colors, 8 emoji icons (advanced section)         | ✅ done           |                                                                                                         |
| Edit habit keeps id & history                                                 | ✅ done           | `updateHabit` preserves id/createdOn                                                                    |
| Delete habit (two-tap confirm)                                                | ✅ changed        | Soft-delete tombstone (D-05) + XP warning line; visible effect matches MVP                              |
| Stats: Sukses 30 Hari / Streak Terbaik / Total XP cards                       | ✅ done           | Rate excludes unlogged today (D-20 fix) — the MVP counted it as a miss                                  |
| Stats: 7-day bar chart                                                        | ✅ done           |                                                                                                         |
| Stats: 13-week heatmap + legend                                               | ✅ done           | Adds an "in progress" state for unlogged today (D-20); skipped = blue cell                              |
| Stats: per-habit 30-day breakdown + streak + edit shortcut                    | ✅ done           |                                                                                                         |
| Journal: 5-mood selector, note, save (note required)                          | ✅ done           |                                                                                                         |
| Journal: reflection history (date, time, mood, note)                          | ✅ done           | Time shown from `createdAt`; MVP stored a separate `time` field                                         |
| Journal: unsaved draft survives tab/date switches                             | ✅ done (fix)     | Per-date in-memory draft (D-18); MVP lost input on re-render                                            |
| Journal: delete entry                                                         | ✅ done (fix)     | Two-step confirm (D-19); MVP had no delete                                                              |
| Coach: 3 sub-tabs (Plan / Strength / Guide)                                   | ✅ done           |                                                                                                         |
| Coach: control card (phase badge, race date, week title, jump select)         | ✅ done           | Race date and week ranges computed from the start date (D-10)                                           |
| Coach: marathon start date input                                              | ✅ done           | Writes the profile setting; coach and settings share it                                                 |
| Coach: week detail (sessions, 💡 note, "Senin: Istirahat")                    | ✅ done           |                                                                                                         |
| Coach: "Sinkronkan Jadwal Lari Mgg N ke Habit"                                | ✅ changed        | One canonical `marathon_run` habit, never duplicated (D-11); MVP updated the first flagged habit        |
| Coach: 3 graduation gates (Lulus/Ulangi/Turun 21K + fallbacks)                | ✅ done           | Tap-to-clear toggle preserved; statuses persisted with timestamps (D-31)                                |
| Coach: 4-phase accordion with week rows                                       | ✅ done           | Titles/ranges derived from plan data (D-30)                                                             |
| Strength: intro card + A/B exercise lists                                     | ✅ done           | Verbatim from the MVP                                                                                   |
| "+ Habit Rab & Jum" (strength habits)                                         | ✅ changed        | Idempotent by `strength_a`/`strength_b` kind; Wed/Fri 17:30                                             |
| Workout timer 45s (start/pause/resume/reset)                                  | ✅ changed        | Wall-clock `endsAt` (D-29); MVP's `setInterval` drifted when throttled                                  |
| Guide tab (golden rules, pain traffic lights, nutrition/Ramadan, race plan)   | ✅ done           | Verbatim                                                                                                |
| Settings: nickname, sound toggle                                              | ✅ done           | Sound drives the same profile field the audio lib reads                                                 |
| Settings: theme                                                               | ✅ done           | Explicit Gelap/Terang buttons in addition to the header toggle                                          |
| Settings: notification request                                                | ⏳ placeholder    | Disabled "segera hadir" button; real Web Push is Phase 6                                                |
| Settings: paket reset shortcut                                                | ✅ done           |                                                                                                         |
| Export JSON backup                                                            | ✅ added          | MVP had no export (D-27)                                                                                |
| Import from MVP (paste/file → preview → merge/replace → report)               | ✅ added          | Uses `importLegacyMvp`; garbage never writes (D-02/D-27)                                                |
| Danger zone "Hapus semua data" (two-tap)                                      | ✅ done           | Keeps theme + sound only (D-26)                                                                         |
| Sounds engine                                                                 | ✅ changed        | WebAudio oscillators, no Tone.js (D-24); lazy init on first gesture                                     |
| Storage                                                                       | ✅ changed        | Dexie/IndexedDB via repositories + outbox-ready schema; localStorage replaced                           |
| Accessibility (focus trap, Esc, labelled controls, reduced motion)            | ✅ improved       | Sheets use Radix Dialog via vaul; MVP modals were plain divs (D-23)                                     |
| Habit archive                                                                 | ⛔ not in UI      | Domain supports it; the MVP never exposed archiving, so neither does Phase 2                            |

## Manual check (human, on a real phone)

1. `pnpm dev` → create habit via FAB → check in → counter habit increments → reload → all persists.
2. Level up: check in ~7 habits worth of XP → "🎉 Naik level!" toast + sound once.
3. Weekly strip: dots match done state, past-day view shows the "Kembali ke hari ini" bar.
4. Journal: type text, switch tab and back → draft restored; save; entry appears in history.
5. Coach: change start date → race date/week ranges shift; set gate Lulus → green card; second tap clears.
6. Coach sync week → habit appears in Today on Tue/Thu/Sun (week ≤ 8).
7. Settings: export JSON downloads; import your real MVP payload (merge) → habits/logs/XP identical to the MVP app.
8. Theme toggle + dark contrast; sound toggle mutes all cues.
9. Keyboard: Tab through a sheet, Esc closes, focus returns; reduced motion = no float/pop animations.
