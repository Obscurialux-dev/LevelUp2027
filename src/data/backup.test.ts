import { beforeEach, describe, expect, it } from 'vitest'
import { db } from './db'
import {
  createHabit,
  setLog,
  upsertJournal,
  setGateStatus,
  ensureProfile,
  readSnapshot,
  clearAllData,
  listHabits,
  listAllLogs,
} from './repositories'
import { exportAll, importBackup, importLegacyMvp } from './backup'
import { calculateXp } from '@/domain/xp'
import { calculateGlobalBestStreak, calculateGlobalCurrentStreak } from '@/domain/streak'
import { habitLogsToIndex } from '@/domain/logs'

const TODAY = '2026-11-27'

async function freshDb() {
  await db.delete()
  await db.open()
}

describe('backup / import / export', () => {
  beforeEach(freshDb)

  it('(a) export -> wipe -> importBackup restores identical habits/logs and derived XP + streaks', async () => {
    const air = await createHabit({
      name: 'Minum air',
      timeOfDay: 'pagi',
      reminder: '07:00',
      color: 'blue',
      icon: '💧',
      days: [0, 1, 2, 3, 4, 5, 6],
      target: 8,
      unit: 'gelas',
      createdOn: '2026-11-01',
      kind: 'custom',
    })
    const lari = await createHabit({
      name: 'Lari pagi',
      timeOfDay: 'pagi',
      reminder: '05:30',
      color: 'emerald',
      icon: '🏃',
      days: [0, 2, 4],
      target: 1,
      unit: 'sesi',
      createdOn: '2026-11-02',
      kind: 'marathon_run',
    })
    await setLog({ habitId: air.id, logDate: '2026-11-25', status: 'done', count: 5 })
    await setLog({ habitId: air.id, logDate: '2026-11-26', status: 'done' })
    await setLog({ habitId: air.id, logDate: TODAY, status: 'skipped' })
    await setLog({ habitId: lari.id, logDate: '2026-11-24', status: 'done' })
    await upsertJournal({ entryDate: '2026-11-26', mood: '🔥', note: 'Hari produktif!' })
    await setGateStatus('gate1', 'passed', 'Lancar')
    await ensureProfile()

    const backup = await exportAll()
    expect(backup.app).toBe('levelup-2027')
    expect(backup.version).toBe(1)

    const derivedBefore = (() => {
      const snapshot = backup.data
      const logs = habitLogsToIndex(snapshot.logs)
      return {
        xp: calculateXp(snapshot.habits, logs, TODAY),
        best: calculateGlobalBestStreak(snapshot.habits, logs, TODAY),
        current: calculateGlobalCurrentStreak(snapshot.habits, logs, TODAY),
      }
    })()
    expect(derivedBefore.xp.xp).toBeGreaterThan(0)
    expect(derivedBefore.current).toBeGreaterThan(0)

    await clearAllData()
    expect(await listHabits()).toHaveLength(0)

    const report = await importBackup(backup, { mode: 'replace' })
    expect(report.mode).toBe('replace')
    expect(report.counts.habits).toBe(2)
    expect(report.counts.logs).toBe(4)
    expect(report.counts.journals).toBe(1)
    expect(report.counts.gates).toBe(1)
    expect(report.counts.settings).toBe(1)

    const after = await readSnapshot()
    const byId = <T extends { id: string }>(rows: T[]) =>
      [...rows].sort((a, b) => a.id.localeCompare(b.id))
    expect(byId(after.habits)).toEqual(byId(backup.data.habits))
    expect(byId(after.logs)).toEqual(byId(backup.data.logs))
    expect(after.journals).toEqual(backup.data.journals)
    expect(after.gates).toEqual(backup.data.gates)
    expect(after.settings).toEqual(backup.data.settings)

    const logsAfter = habitLogsToIndex(after.logs)
    expect(calculateXp(after.habits, logsAfter, TODAY)).toEqual(derivedBefore.xp)
    expect(calculateGlobalBestStreak(after.habits, logsAfter, TODAY)).toBe(derivedBefore.best)
    expect(calculateGlobalCurrentStreak(after.habits, logsAfter, TODAY)).toBe(derivedBefore.current)
  })

  it('(b) importLegacyMvp maps bare-string logs and flags to kind, and returns a report', async () => {
    const report = await importLegacyMvp({
      habits: [
        {
          id: 'h_1700000000000_101',
          name: 'Minum air',
          timeOfDay: 'pagi',
          reminder: '07:00',
          color: 'blue',
          icon: '💧',
          days: [0, 1, 2, 3, 4, 5, 6],
          target: 8,
          unit: 'gelas',
          createdAt: '2026-11-02',
        },
        {
          id: 'h_1700000000001_102',
          name: 'Lari pagi',
          timeOfDay: 'pagi',
          reminder: '05:30',
          color: 'emerald',
          icon: '🏃',
          days: [0, 2, 4],
          target: 1,
          unit: '',
          createdAt: '2026-11-02',
          isMarathonRun: true,
        },
        {
          id: 'h_1700000000002_103',
          name: 'Strength A',
          timeOfDay: 'malam',
          reminder: '17:30',
          color: 'amber',
          icon: '💪',
          days: [3],
          target: 1,
          unit: '',
          createdAt: '2026-11-04',
          isStrengthA: true,
        },
      ],
      logs: {
        '2026-11-26': {
          h_1700000000000_101: 'done',
          h_1700000000001_102: 'done',
        },
        '2026-11-25': {
          h_1700000000000_101: { status: 'done', count: 3 },
        },
      },
      theme: 'dark',
      soundEnabled: false,
      nickname: 'Budi',
      marathonStartDate: '2026-11-30',
    })

    expect(report.mode).toBe('merge')
    expect(report.counts.habits).toBe(3)
    expect(report.counts.logs).toBe(3)
    expect(report.counts.settings).toBe(1)
    expect(report.warnings).toEqual([])
    expect(report.skipped).toEqual([])

    const habits = await listHabits()
    const byName = Object.fromEntries(habits.map((habit) => [habit.name, habit]))
    expect(byName['Minum air']?.kind).toBe('custom')
    expect(byName['Lari pagi']?.kind).toBe('marathon_run')
    expect(byName['Strength A']?.kind).toBe('strength_a')

    // Bare-string 'done' logs take the habit target as count; object logs keep theirs.
    const logs = await listAllLogs()
    const counts = Object.fromEntries(logs.map((log) => [log.logDate + log.habitId, log.count]))
    const air = byName['Minum air']!
    const lari = byName['Lari pagi']!
    expect(counts['2026-11-26' + air.id]).toBe(8)
    expect(counts['2026-11-25' + air.id]).toBe(3)
    expect(counts['2026-11-26' + lari.id]).toBe(1)

    const profile = await readSnapshot().then((snap) => snap.settings)
    expect(profile).toMatchObject({ nickname: 'Budi', soundEnabled: false })
  })

  it('(c) invalid record or garbage input never corrupts the DB', async () => {
    const habit = await createHabit({
      name: 'Minum air',
      timeOfDay: 'pagi',
      reminder: '07:00',
      color: 'blue',
      icon: '💧',
      days: [0, 1, 2, 3, 4, 5, 6],
      target: 8,
      unit: 'gelas',
      createdOn: '2026-11-01',
      kind: 'custom',
    })
    await setLog({ habitId: habit.id, logDate: TODAY, status: 'done' })

    // Garbage into the MVP import: resolves with a failed report, writes nothing.
    const garbageReport = await importLegacyMvp('not json at all')
    expect(garbageReport.counts.habits).toBe(0)
    expect(garbageReport.skipped.map((issue) => issue.row)).toContain('payload')

    // An invalid backup record is rejected up front with a typed error.
    await expect(
      importBackup({
        app: 'levelup-2027',
        version: 1,
        exportedAt: '2026-11-27T12:00:00.000Z',
        data: {
          habits: [{ ...habit, target: 0 }],
          logs: [],
          journals: [],
          settings: null,
          gates: [],
        },
      }),
    ).rejects.toThrow('Backup tidak valid')

    // Both paths left the DB exactly as it was.
    const after = await readSnapshot()
    expect(after.habits).toHaveLength(1)
    expect(after.habits[0]?.name).toBe('Minum air')
    expect(after.logs).toHaveLength(1)
    expect(after.logs[0]?.status).toBe('done')
    expect(after.journals).toEqual([])
    expect(after.settings).toBeNull()
  })
})
