import { describe, expect, it, beforeEach } from 'vitest'
import { db } from './db'
import {
  listHabits,
  getHabit,
  createHabit,
  updateHabit,
  archiveHabit,
  unarchiveHabit,
  softDeleteHabit,
  restoreHabit,
  getLog,
  listLogsForDate,
  listLogsBetween,
  listAllLogs,
  setLog,
  clearLog,
  getJournalByDate,
  listJournals,
  upsertJournal,
  deleteJournal,
  createDefaultProfile,
  getProfile,
  ensureProfile,
  updateProfile,
  listGates,
  getGate,
  setGateStatus,
  readSnapshot,
  applySnapshot,
  clearAllData,
} from './repositories'

const TODAY = '2026-11-27'
const YESTERDAY = '2026-11-26'

async function freshDb() {
  await db.delete()
  await db.open()
}

function makeHabitInput(overrides: Record<string, unknown> = {}) {
  return {
    name: 'Minum air',
    timeOfDay: 'pagi' as const,
    reminder: '07:00',
    color: 'blue' as const,
    icon: '💧',
    days: [0, 1, 2, 3, 4, 5, 6],
    target: 8,
    unit: 'gelas',
    createdOn: '2026-11-01',
    kind: 'custom' as const,
    ...overrides,
  }
}

/** `nowIso()` has millisecond resolution; wait so consecutive writes differ. */
async function tick(ms = 5): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms))
}

describe('Dexie database schema', () => {
  beforeEach(async () => {
    await freshDb()
  })

  it('has all five tables with the expected names', () => {
    expect(db.tables.map((t) => t.name).sort()).toEqual([
      'gates',
      'habits',
      'journals',
      'logs',
      'outbox',
      'settings',
    ])
  })

  it('the outbox table exists and is empty', async () => {
    expect(db.tables.some((t) => t.name === 'outbox')).toBe(true)
    expect(await db.table('outbox').count()).toBe(0)
  })
})

describe('Habit repository', () => {
  beforeEach(async () => {
    await freshDb()
  })

  it('creates a habit with a uuid, timestamps and defaults', async () => {
    const habit = await createHabit(makeHabitInput())
    expect(habit.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i)
    expect(habit.createdAt).toBe(habit.updatedAt)
    expect(habit.archivedAt).toBeNull()
    expect(habit.deletedAt).toBeNull()
    expect(habit.userId).toBeNull()
    expect(habit.templateId).toBeNull()
  })

  it('lists habits sorted by createdAt and excludes deleted by default', async () => {
    await createHabit(makeHabitInput({ name: 'A', createdOn: '2026-11-02' }))
    await new Promise((resolve) => setTimeout(resolve, 5))
    await createHabit(makeHabitInput({ name: 'B', createdOn: '2026-11-01' }))
    const softDeleted = await createHabit(makeHabitInput({ name: 'C', createdOn: '2026-11-03' }))
    await softDeleteHabit(softDeleted.id)
    const list = await listHabits()
    // Sorting is by createdAt strings; the test creates A then B with a small delay
    expect(list.map((h) => h.name)).toEqual(['A', 'B'])
  })

  it('includes archived but not deleted with the right options', async () => {
    const archived = await createHabit(makeHabitInput({ name: 'Archived' }))
    await archiveHabit(archived.id)
    const deleted = await createHabit(makeHabitInput({ name: 'Deleted' }))
    await softDeleteHabit(deleted.id)

    expect((await listHabits({ includeArchived: true })).map((h) => h.name)).toEqual(['Archived'])
    expect((await listHabits({ includeArchived: false })).map((h) => h.name)).toEqual([])
    expect((await listHabits({ includeDeleted: true })).map((h) => h.name)).toEqual([
      'Archived',
      'Deleted',
    ])
  })

  it('gets a habit by id and returns null for deleted', async () => {
    const habit = await createHabit(makeHabitInput())
    expect(await getHabit(habit.id)).toEqual(habit)
    await softDeleteHabit(habit.id)
    expect(await getHabit(habit.id)).toBeNull()
  })

  it('updates a habit and bumps updatedAt', async () => {
    const habit = await createHabit(makeHabitInput())
    const before = habit.updatedAt
    await new Promise((resolve) => setTimeout(resolve, 5))
    const updated = await updateHabit(habit.id, { name: 'New name', target: 5 })
    expect(updated.name).toBe('New name')
    expect(updated.target).toBe(5)
    expect(updated.updatedAt).not.toBe(before)
    expect(updated.createdAt).toBe(habit.createdAt) // immutable
    expect(updated.id).toBe(habit.id)
  })

  it('throws when updating a missing or deleted habit', async () => {
    await expect(updateHabit('missing-id', { name: 'X' })).rejects.toThrow('Habit not found')
    const habit = await createHabit(makeHabitInput())
    await softDeleteHabit(habit.id)
    await expect(updateHabit(habit.id, { name: 'X' })).rejects.toThrow('Habit not found')
  })

  it('archives and unarchives with timestamp bumps', async () => {
    const habit = await createHabit(makeHabitInput())
    await tick()
    const archived = await archiveHabit(habit.id)
    expect(archived.archivedAt).not.toBeNull()
    expect(archived.updatedAt).not.toBe(habit.updatedAt)
    expect(await listHabits({ includeArchived: false })).toHaveLength(0)

    await tick()
    const unarchived = await unarchiveHabit(habit.id)
    expect(unarchived.archivedAt).toBeNull()
    expect(unarchived.updatedAt).not.toBe(archived.updatedAt)
    expect(await listHabits({ includeArchived: false })).toHaveLength(1)
  })

  it('soft deletes and restores', async () => {
    const habit = await createHabit(makeHabitInput())
    await softDeleteHabit(habit.id)
    expect(await listHabits()).toHaveLength(0)
    expect(await getHabit(habit.id)).toBeNull()
    const restored = await restoreHabit(habit.id)
    expect(restored.deletedAt).toBeNull()
    expect(await listHabits()).toHaveLength(1)
  })

  it('restore throws if the habit does not exist', async () => {
    await expect(restoreHabit('missing-id')).rejects.toThrow('Habit not found')
  })

  it('uses a provided id and preserves templateId/userId', async () => {
    const habit = await createHabit(
      makeHabitInput({ id: 'my-custom-id', templateId: 'reset-air', userId: 'user-123' }),
    )
    expect(habit.id).toBe('my-custom-id')
    expect(habit.templateId).toBe('reset-air')
    expect(habit.userId).toBe('user-123')
  })

  it('validates required fields on create', async () => {
    await expect(createHabit({ ...makeHabitInput(), name: '' })).rejects.toThrow('Invalid habit')
    await expect(createHabit({ ...makeHabitInput(), days: [] })).rejects.toThrow('Invalid habit')
    await expect(createHabit({ ...makeHabitInput(), target: 0 })).rejects.toThrow('Invalid habit')
    await expect(createHabit({ ...makeHabitInput(), createdOn: 'not-a-date' })).rejects.toThrow(
      'Invalid habit',
    )
  })
})

describe('Habit log repository', () => {
  beforeEach(async () => {
    await freshDb()
  })

  it('creates a log with a uuid and timestamps', async () => {
    const habit = await createHabit(makeHabitInput({ target: 5 }))
    const log = await setLog({ habitId: habit.id, logDate: TODAY, status: 'done' })
    expect(log.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i)
    expect(log.habitId).toBe(habit.id)
    expect(log.logDate).toBe(TODAY)
    expect(log.status).toBe('done')
    expect(log.count).toBe(5) // defaults to target for done
    expect(log.createdAt).toBe(log.updatedAt)
    expect(log.deletedAt).toBeNull()
  })

  it('uses an explicit count when provided', async () => {
    const habit = await createHabit(makeHabitInput({ target: 10 }))
    const log = await setLog({ habitId: habit.id, logDate: TODAY, status: 'done', count: 3 })
    expect(log.count).toBe(3)
    expect(log.updatedAt).toBe(log.createdAt)
  })

  it('clamps count to non-negative integers', async () => {
    const habit = await createHabit(makeHabitInput())
    const log = await setLog({ habitId: habit.id, logDate: TODAY, status: 'done', count: -7 })
    expect(log.count).toBe(0)
    const log2 = await setLog({ habitId: habit.id, logDate: YESTERDAY, status: 'done', count: 2.9 })
    expect(log2.count).toBe(2)
  })

  it('skipped/missed defaults count to 0', async () => {
    const habit = await createHabit(makeHabitInput({ target: 5 }))
    const skipped = await setLog({ habitId: habit.id, logDate: TODAY, status: 'skipped' })
    expect(skipped.count).toBe(0)
    const missed = await setLog({ habitId: habit.id, logDate: YESTERDAY, status: 'missed' })
    expect(missed.count).toBe(0)
  })

  it('upserts on the same (habitId, logDate) without duplicating', async () => {
    const habit = await createHabit(makeHabitInput())
    await setLog({ habitId: habit.id, logDate: TODAY, status: 'missed' })
    await tick()
    const log = await setLog({ habitId: habit.id, logDate: TODAY, status: 'done' })
    expect(log.status).toBe('done')
    expect(await listAllLogs()).toHaveLength(1)
    expect(log.count).toBe(habit.target)
    // updatedAt bumped, createdAt preserved
    expect(log.updatedAt).not.toBe(log.createdAt)
  })

  it('gets a single log by composite key and ignores deleted', async () => {
    const habit = await createHabit(makeHabitInput())
    await setLog({ habitId: habit.id, logDate: TODAY, status: 'done' })
    expect(await getLog(habit.id, TODAY)).toMatchObject({ status: 'done', count: habit.target })
    await clearLog(habit.id, TODAY)
    expect(await getLog(habit.id, TODAY)).toBeNull()
  })

  it('lists logs for a date and filters deleted by default', async () => {
    const habit = await createHabit(makeHabitInput())
    await setLog({ habitId: habit.id, logDate: TODAY, status: 'done' })
    await setLog({ habitId: habit.id, logDate: YESTERDAY, status: 'missed' })
    await clearLog(habit.id, YESTERDAY)
    expect((await listLogsForDate(TODAY)).map((l) => l.status)).toEqual(['done'])
    // listLogsForDate always filters deleted
    expect((await listLogsForDate(YESTERDAY)).map((l) => l.status)).toEqual([])
    // listLogsBetween supports includeDeleted
    expect(
      (await listLogsBetween(YESTERDAY, YESTERDAY, { includeDeleted: true })).map((l) => l.status),
    ).toEqual(['missed'])
  })

  it('lists logs between dates (inclusive)', async () => {
    const habit = await createHabit(makeHabitInput())
    await setLog({ habitId: habit.id, logDate: '2026-11-20', status: 'done' })
    await setLog({ habitId: habit.id, logDate: '2026-11-25', status: 'done' })
    await setLog({ habitId: habit.id, logDate: '2026-11-27', status: 'done' })
    expect((await listLogsBetween('2026-11-21', '2026-11-26')).map((l) => l.logDate)).toEqual([
      '2026-11-25',
    ])
    expect(
      (await listLogsBetween('2026-11-25', '2026-11-27', { includeDeleted: true })).map(
        (l) => l.logDate,
      ),
    ).toEqual(['2026-11-25', '2026-11-27'])
  })

  it('clears a log via soft delete', async () => {
    const habit = await createHabit(makeHabitInput())
    await setLog({ habitId: habit.id, logDate: TODAY, status: 'done' })
    await clearLog(habit.id, TODAY)
    expect(await getLog(habit.id, TODAY)).toBeNull()
    const logs = await listAllLogs({ includeDeleted: true })
    expect(logs).toHaveLength(1)
    expect(logs[0]!.deletedAt).not.toBeNull()
  })
})

describe('Journal repository', () => {
  beforeEach(async () => {
    await freshDb()
  })

  it('upserts a journal entry with uuid and timestamps', async () => {
    const entry = await upsertJournal({ entryDate: TODAY, mood: '🔥', note: 'Hari bagus' })
    expect(entry.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i)
    expect(entry.entryDate).toBe(TODAY)
    expect(entry.mood).toBe('🔥')
    expect(entry.note).toBe('Hari bagus')
    expect(entry.createdAt).toBe(entry.updatedAt)
  })

  it('reuses id and createdAt on upsert for the same date', async () => {
    const first = await upsertJournal({ entryDate: TODAY, mood: '🔥', note: 'Pertama' })
    await new Promise((resolve) => setTimeout(resolve, 5))
    const second = await upsertJournal({ entryDate: TODAY, mood: '😊', note: 'Kedua' })
    expect(second.id).toBe(first.id)
    expect(second.createdAt).toBe(first.createdAt)
    expect(second.updatedAt).not.toBe(first.updatedAt)
    expect(second.mood).toBe('😊')
    expect(second.note).toBe('Kedua')
  })

  it('gets by date and returns null for deleted', async () => {
    await upsertJournal({ entryDate: TODAY, mood: '🔥', note: 'Ada' })
    expect(await getJournalByDate(TODAY)).toMatchObject({ mood: '🔥', note: 'Ada' })
    await deleteJournal(TODAY)
    expect(await getJournalByDate(TODAY)).toBeNull()
  })

  it('lists journals sorted by date and filters deleted', async () => {
    await upsertJournal({ entryDate: '2026-11-25', mood: '😊', note: 'Lebih awal' })
    await upsertJournal({ entryDate: TODAY, mood: '🔥', note: 'Hari ini' })
    await upsertJournal({ entryDate: YESTERDAY, mood: '😐', note: 'Kemarin' })
    await deleteJournal('2026-11-25')
    expect((await listJournals()).map((j) => j.entryDate)).toEqual([YESTERDAY, TODAY])
    expect((await listJournals(true)).map((j) => j.entryDate)).toEqual([
      '2026-11-25',
      YESTERDAY,
      TODAY,
    ])
  })

  it('validates note non-empty and date format', async () => {
    await expect(upsertJournal({ entryDate: TODAY, mood: '🔥', note: '' })).rejects.toThrow(
      'Invalid journal entry',
    )
    await expect(
      upsertJournal({ entryDate: '26-11-2026', mood: '🔥', note: 'Bad' }),
    ).rejects.toThrow('Invalid journal entry')
  })
})

describe('Profile / settings repository', () => {
  beforeEach(async () => {
    await freshDb()
  })

  it('createDefaultProfile returns a complete profile with defaults', () => {
    const profile = createDefaultProfile()
    expect(profile.id).toBe('profile')
    expect(profile.nickname).toBe('')
    expect(profile.timezone).toBe('Asia/Jakarta')
    expect(profile.theme).toBe('dark')
    expect(profile.soundEnabled).toBe(true)
    expect(profile.marathonStartDate).toBe('2026-11-30')
    expect(profile.createdAt).toBe(profile.updatedAt)
    expect(profile.deletedAt).toBeNull()
    expect(profile.userId).toBeNull()
  })

  it('getProfile returns null when nothing is stored', async () => {
    expect(await getProfile()).toBeNull()
  })

  it('ensureProfile is idempotent and returns the existing profile', async () => {
    const first = await ensureProfile()
    await new Promise((resolve) => setTimeout(resolve, 5))
    const second = await ensureProfile()
    expect(second.id).toBe(first.id)
    expect(second.createdAt).toBe(first.createdAt)
    expect(second.updatedAt).toBe(first.updatedAt) // no change
  })

  it('updateProfile merges fields and bumps updatedAt', async () => {
    await ensureProfile()
    await new Promise((resolve) => setTimeout(resolve, 5))
    const updated = await updateProfile({ nickname: 'Budi', soundEnabled: false })
    expect(updated.nickname).toBe('Budi')
    expect(updated.soundEnabled).toBe(false)
    expect(updated.timezone).toBe('Asia/Jakarta') // unchanged
    expect(updated.updatedAt).not.toBe(updated.createdAt)
  })

  it('validates timezone and theme on update', async () => {
    await ensureProfile()
    await expect(updateProfile({ timezone: 'Mars/Olympus' })).rejects.toThrow(
      'Invalid profile settings',
    )
    await expect(updateProfile({ theme: 'sepia' as 'dark' | 'light' })).rejects.toThrow(
      'Invalid profile settings',
    )
  })

  it('updateProfile bootstraps a default profile when none exists yet', async () => {
    expect(await getProfile()).toBeNull()
    const created = await updateProfile({ nickname: 'Budi' })
    expect(created.nickname).toBe('Budi')
    expect(created.theme).toBe('dark')
    expect(await getProfile()).toEqual(created)
  })
})

describe('Graduation gates repository', () => {
  beforeEach(async () => {
    await freshDb()
  })

  it('lists empty gates initially', async () => {
    expect(await listGates()).toEqual([])
  })

  it('sets a gate status with uuid and timestamps', async () => {
    const gate = await setGateStatus('gate1', 'passed', 'Lancar!')
    expect(gate?.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i)
    expect(gate?.gateId).toBe('gate1')
    expect(gate?.status).toBe('passed')
    expect(gate?.note).toBe('Lancar!')
    expect(gate?.createdAt).toBe(gate?.updatedAt)
  })

  it('updates an existing gate and bumps updatedAt', async () => {
    await setGateStatus('gate1', 'passed')
    await new Promise((resolve) => setTimeout(resolve, 5))
    const gate = await setGateStatus('gate1', 'repeat', 'Perlu ulang')
    expect(gate?.status).toBe('repeat')
    expect(gate?.note).toBe('Perlu ulang')
    expect(gate?.updatedAt).not.toBe(gate?.createdAt)
  })

  it('clears a gate with null (soft delete)', async () => {
    await setGateStatus('gate1', 'passed')
    expect(await setGateStatus('gate1', null)).toBeNull()
    expect(await listGates()).toEqual([])
    // A cleared (soft-deleted) gate also reads as null by id.
    expect(await getGate('gate1')).toBeNull()
    expect((await listGates(true)).map((g) => g.gateId)).toEqual(['gate1'])
  })

  it('getGate returns the active gate', async () => {
    await setGateStatus('gate2', 'downgrade')
    const gate = await getGate('gate2')
    expect(gate?.status).toBe('downgrade')
    expect(await getGate('gate9' as const as 'gate1' | 'gate2' | 'gate3')).toBeNull()
  })
})

describe('Snapshot import / export', () => {
  beforeEach(async () => {
    await freshDb()
  })

  it('reads an empty snapshot with all tables', async () => {
    const snap = await readSnapshot()
    expect(snap.habits).toEqual([])
    expect(snap.logs).toEqual([])
    expect(snap.journals).toEqual([])
    expect(snap.gates).toEqual([])
    expect(snap.settings).toBeNull()
  })

  it('round-trips a full snapshot in replace mode with identical derived values', async () => {
    const habit = await createHabit(makeHabitInput())
    await setLog({ habitId: habit.id, logDate: TODAY, status: 'done' })
    await upsertJournal({ entryDate: TODAY, mood: '🔥', note: 'Catatan' })
    await setGateStatus('gate1', 'passed')
    await ensureProfile()

    const snap = await readSnapshot()
    await clearAllData()
    const report = await applySnapshot(snap, 'replace')

    expect(report.mode).toBe('replace')
    expect(report.habits).toBe(1)
    expect(report.logs).toBe(1)
    expect(report.journals).toBe(1)
    expect(report.gates).toBe(1)
    expect(report.settings).toBe(1)

    // Verify derived XP/Streaks unchanged by checking domain logic inputs
    const restoredHabit = (await listHabits())[0]
    const restoredLog = (await listAllLogs())[0]
    expect(restoredHabit).toBeDefined()
    expect(restoredLog).toBeDefined()
    expect(restoredHabit!.id).toBe(habit.id)
    expect(restoredLog!.habitId).toBe(habit.id)
    expect(restoredLog!.status).toBe('done')
  })

  it('merge mode preserves existing rows and reuses ids for unique keys', async () => {
    const habit = await createHabit(makeHabitInput())
    const log = await setLog({ habitId: habit.id, logDate: TODAY, status: 'done' })
    const journal = await upsertJournal({ entryDate: TODAY, mood: '🔥', note: 'Awal' })
    await setGateStatus('gate1', 'passed')

    const snap = {
      habits: [habit],
      logs: [
        { ...log, status: 'skipped' as const, count: 0 }, // same habit+date
      ],
      journals: [
        { ...journal, mood: '😊', note: 'Baru' }, // same date, reuse id/createdAt
      ],
      gates: [{ ...(await getGate('gate1'))!, status: 'repeat' as const, note: 'Ulang' }],
      settings: null,
    }

    const report = await applySnapshot(snap, 'merge')
    expect(report.habits).toBe(1)
    expect(report.logs).toBe(1)
    expect(report.journals).toBe(1)
    expect(report.gates).toBe(1)

    const mergedLog = await getLog(habit.id, TODAY)
    expect(mergedLog?.id).toBe(log.id) // same id
    expect(mergedLog?.status).toBe('skipped')

    const mergedJournal = await getJournalByDate(TODAY)
    expect(mergedJournal?.id).toBe(journal.id)
    expect(mergedJournal?.note).toBe('Baru')

    const mergedGate = await getGate('gate1')
    expect(mergedGate?.id).toMatch(/^[0-9a-f-]{36}$/i)
    expect(mergedGate?.status).toBe('repeat')
  })

  it('merge mode adds snapshot rows whose keys have no local match', async () => {
    const habit = await createHabit(makeHabitInput())
    const existingLog = await setLog({ habitId: habit.id, logDate: TODAY, status: 'done' })
    const existingJournal = await upsertJournal({ entryDate: TODAY, mood: '🔥', note: 'Ada' })

    const snap = {
      habits: [habit],
      logs: [
        existingLog, // matches locally -> keeps its id
        { ...existingLog, id: 'new-log-id', logDate: YESTERDAY, status: 'missed' as const }, // no match -> new id kept
      ],
      journals: [
        existingJournal, // matches locally
        { ...existingJournal, id: 'new-journal-id', entryDate: YESTERDAY, note: 'Kemarin' }, // no match
      ],
      gates: [],
      settings: null,
    }

    const report = await applySnapshot(snap, 'merge')
    expect(report.logs).toBe(2)
    expect(report.journals).toBe(2)

    // Matched rows reuse local ids; unmatched rows keep their snapshot ids.
    expect((await getLog(habit.id, TODAY))?.id).toBe(existingLog.id)
    expect((await getLog(habit.id, YESTERDAY))?.id).toBe('new-log-id')
    expect((await getJournalByDate(TODAY))?.id).toBe(existingJournal.id)
    expect((await getJournalByDate(YESTERDAY))?.id).toBe('new-journal-id')
  })

  it('validateSnapshot throws on invalid rows and rolls back only the transaction', async () => {
    const habit = await createHabit(makeHabitInput())
    await expect(
      applySnapshot({
        habits: [{ ...habit, target: 0 }],
        logs: [],
        journals: [],
        gates: [],
        settings: null,
      }),
    ).rejects.toThrow('Invalid habit')
    const habitsAfter = await listHabits()
    expect(habitsAfter).toHaveLength(1)
    expect(habitsAfter[0]?.name).toBe('Minum air')
  })

  it('clearAllData empties every table in one transaction', async () => {
    await createHabit(makeHabitInput())
    await setLog({ habitId: (await listHabits())[0]!.id, logDate: TODAY, status: 'done' })
    await upsertJournal({ entryDate: TODAY, mood: '🔥', note: 'Ada' })
    await setGateStatus('gate1', 'passed')
    await ensureProfile()

    await clearAllData()

    const snap = await readSnapshot()
    expect(snap.habits).toEqual([])
    expect(snap.logs).toEqual([])
    expect(snap.journals).toEqual([])
    expect(snap.gates).toEqual([])
    expect(snap.settings).toBeNull()
  })
})
