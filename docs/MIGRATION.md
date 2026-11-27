# Migrating from the MVP

`localStorage` is bound to the origin that created it. The new app cannot read
the old origin's data directly, so export it from the old page first.

## 1. Copy the MVP payload

Open the **old MVP page** (the origin that currently stores your data), open
DevTools → Console, and run this one-liner:

```js
copy(localStorage.getItem('levelup2027.v1'))
```

The JSON is now on your clipboard. Paste it into a text file as a backup. Keep
that file until the import is verified.

If the console is unavailable, run this variant to download a file instead:

```js
;(() => {
  const v = localStorage.getItem('levelup2027.v1')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([v ?? ''], { type: 'application/json' }))
  a.download = 'levelup2027-mvp-backup.json'
  a.click()
  URL.revokeObjectURL(a.href)
})()
```

## 2. Import into LevelUp 2027

Until Phase 2 ships, keep the JSON file safe. In Phase 2:

1. Open **Settings → Import dari MVP**.
2. Paste the JSON or upload the file.
3. Review the validation report (habits accepted, logs mapped, rows rejected).
4. Confirm once. The import is committed in a single transaction; a failed
   validation changes nothing.

The import maps legacy bare-string logs (`"done"`, `"skipped"`, `"missed"`) to
`{ status, count }` and legacy flags to `kind`:

| Legacy                | New `kind`     |
| --------------------- | -------------- |
| `isMarathonRun: true` | `marathon_run` |
| `isStrengthA: true`   | `strength_a`   |
| `isStrengthB: true`   | `strength_b`   |

If a habit has more than one flag, `marathon_run` wins, then `strength_a`, then
`strength_b`; the report lists the collision. Invalid rows are rejected with a
reason and never silently rescheduled.

## 3. Export and verify

After import, use **Settings → Export data** to download a JSON backup and
compare counts: habits, logged days, journal entries, gate statuses, nickname,
theme, sound preference, and marathon start date. Keep the original MVP file
until you have used the new app for at least one week.
