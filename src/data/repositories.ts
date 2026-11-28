import type { Table } from 'dexie'
import { db } from './db'
import type {
  GateId,
  GateResult,
  GateStatus,
  Habit,
  HabitColor,
  HabitKind,
  HabitLog,
  HabitTimeOfDay,
  JournalEntry,
  LogStatus,
  ProfileSettings,
} from '@/domain/schemas'
import {
  gateResultSchema,
  habitLogSchema,
  habitSchema,
  journalEntrySchema,
  profileSettingsSchema,
} from '@/domain/schemas'
import { DEFAULT_MARATHON_START_DATE } from '@/domain/marathon'
import { createId } from '@/lib/id'

export class RepositoryValidationError extends Error {
  readonly issues: string[]

  constructor(label: string, issues: string[]) {
    super(`Invalid ${label}: ${issues.join('; ')}`)
    this.name = 'RepositoryValidationError'
    this.issues = issues
  }
}

function validateWith<T>(
  schema: {
    safeParse: (
      value: unknown,
    ) =>
      | { success: true; data: T }
      | { success: false; error: { issues: { path: PropertyKey[]; message: string }[] } }
  },
  value: unknown,
  label: string,
): T {
  const result = schema.safeParse(value)
  if (result.success) return result.data
  const issues = result.error.issues.map(
    (issue) => `${issue.path.map(String).join('.') || '(root)'}: ${issue.message}`,
  )
  throw new RepositoryValidationError(label, issues)
}

export function nowIso(): string {
  return new Date().toISOString()
}

// ---------------------------------------------------------------------------
// Habits
// ---------------------------------------------------------------------------

export interface HabitCreateInput {
  name: string
  timeOfDay: HabitTimeOfDay
  reminder: string
  color: HabitColor
  icon: string
  days: number[]
  target: number
  unit: string
  createdOn: string
  kind: HabitKind
  id?: string
  templateId?: string | null
  userId?: string | null
}

export interface HabitUpdateInput {
  name?: string
  timeOfDay?: HabitTimeOfDay
  reminder?: string
  color?: HabitColor
  icon?: string
  days?: number[]
  target?: number
  unit?: string
  createdOn?: string
  kind?: HabitKind
  templateId?: string | null
  userId?: string | null
}

export interface HabitListOptions {
  includeArchived?: boolean
  includeDeleted?: boolean
}

export async function listHabits(options: HabitListOptions = {}): Promise<Habit[]> {
  const includeArchived = options.includeArchived ?? true
  const includeDeleted = options.includeDeleted ?? false
  const rows = await db.habits.toArray()
  return rows
    .filter((habit) => {
      if (!includeDeleted && habit.deletedAt) return false
      if (!includeArchived && habit.archivedAt) return false
      return true
    })
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

export async function getHabit(id: string): Promise<Habit | null> {
  const habit = await db.habits.get(id)
  return habit && !habit.deletedAt ? habit : null
}

export async function createHabit(input: HabitCreateInput): Promise<Habit> {
  const timestamp = nowIso()
  const habit = validateWith(
    habitSchema,
    {
      id: input.id ?? createId(),
      name: input.name,
      timeOfDay: input.timeOfDay,
      reminder: input.reminder,
      color: input.color,
      icon: input.icon,
      days: input.days,
      target: input.target,
      unit: input.unit,
      createdOn: input.createdOn,
      kind: input.kind,
      templateId: input.templateId ?? null,
      archivedAt: null,
      createdAt: timestamp,
      updatedAt: timestamp,
      deletedAt: null,
      userId: input.userId ?? null,
    },
    'habit',
  )

  await db.habits.put(habit)
  return habit
}

export async function updateHabit(id: string, patch: HabitUpdateInput): Promise<Habit> {
  const existing = await db.habits.get(id)
  if (!existing || existing.deletedAt) {
    throw new Error(`Habit not found: ${id}`)
  }

  const next = validateWith(
    habitSchema,
    {
      ...existing,
      ...patch,
      id: existing.id,
      createdAt: existing.createdAt,
      updatedAt: nowIso(),
      deletedAt: existing.deletedAt,
    },
    'habit',
  )

  await db.habits.put(next)
  return next
}

/** Archive keeps all history and XP; it only hides the habit from Today. */
export async function archiveHabit(id: string): Promise<Habit> {
  const existing = await db.habits.get(id)
  if (!existing || existing.deletedAt) throw new Error(`Habit not found: ${id}`)
  const next = validateWith(
    habitSchema,
    { ...existing, archivedAt: nowIso(), updatedAt: nowIso() },
    'habit',
  )
  await db.habits.put(next)
  return next
}

export async function unarchiveHabit(id: string): Promise<Habit> {
  const existing = await db.habits.get(id)
  if (!existing || existing.deletedAt) throw new Error(`Habit not found: ${id}`)
  const next = validateWith(
    habitSchema,
    { ...existing, archivedAt: null, updatedAt: nowIso() },
    'habit',
  )
  await db.habits.put(next)
  return next
}

/** Soft delete: the row stays for sync tombstones; callers hide it. */
export async function softDeleteHabit(id: string): Promise<void> {
  const existing = await db.habits.get(id)
  if (!existing) return
  const next = validateWith(
    habitSchema,
    { ...existing, deletedAt: nowIso(), updatedAt: nowIso() },
    'habit',
  )
  await db.habits.put(next)
}

export async function restoreHabit(id: string): Promise<Habit> {
  const existing = await db.habits.get(id)
  if (!existing) throw new Error(`Habit not found: ${id}`)
  const next = validateWith(
    habitSchema,
    { ...existing, deletedAt: null, updatedAt: nowIso() },
    'habit',
  )
  await db.habits.put(next)
  return next
}

// ---------------------------------------------------------------------------
// Habit logs
// ---------------------------------------------------------------------------

export interface SetLogInput {
  habitId: string
  logDate: string
  /** `none` stores partial counter progress, like the MVP rows. */
  status: LogStatus | 'none'
  count?: number
  userId?: string | null
}

export interface LogRangeOptions {
  includeDeleted?: boolean
}

export async function getLog(habitId: string, logDate: string): Promise<HabitLog | null> {
  const row = await db.logs.where('[habitId+logDate]').equals([habitId, logDate]).first()
  return row && !row.deletedAt ? row : null
}

export async function listLogsForDate(logDate: string): Promise<HabitLog[]> {
  const rows = await db.logs.where('logDate').equals(logDate).toArray()
  return rows.filter((row) => !row.deletedAt)
}

export async function listLogsBetween(
  startDate: string,
  endDate: string,
  options: LogRangeOptions = {},
): Promise<HabitLog[]> {
  const rows = await db.logs.where('logDate').between(startDate, endDate, true, true).toArray()
  return options.includeDeleted ? rows : rows.filter((row) => !row.deletedAt)
}

export async function listAllLogs(options: LogRangeOptions = {}): Promise<HabitLog[]> {
  const rows = await db.logs.toArray()
  return options.includeDeleted ? rows : rows.filter((row) => !row.deletedAt)
}

export async function setLog(input: SetLogInput): Promise<HabitLog> {
  const existing = await db.logs
    .where('[habitId+logDate]')
    .equals([input.habitId, input.logDate])
    .first()

  const habit = await db.habits.get(input.habitId)
  const fallbackCount = input.status === 'done' ? (habit?.target ?? 1) : 0
  const rawCount = input.count ?? fallbackCount
  const count = Number.isFinite(rawCount) ? Math.max(0, Math.floor(rawCount)) : fallbackCount
  const timestamp = nowIso()

  const next = validateWith(
    habitLogSchema,
    existing
      ? {
          ...existing,
          status: input.status,
          count,
          updatedAt: timestamp,
          deletedAt: null,
          userId: input.userId ?? existing.userId,
        }
      : {
          id: createId(),
          habitId: input.habitId,
          logDate: input.logDate,
          status: input.status,
          count,
          createdAt: timestamp,
          updatedAt: timestamp,
          deletedAt: null,
          userId: input.userId ?? null,
        },
    'habit log',
  )

  await db.logs.put(next)
  return next
}

/** Clearing a check-in is a soft delete so the change can sync. */
export async function clearLog(habitId: string, logDate: string): Promise<void> {
  const existing = await db.logs.where('[habitId+logDate]').equals([habitId, logDate]).first()
  if (!existing || existing.deletedAt) return
  const next = validateWith(
    habitLogSchema,
    { ...existing, deletedAt: nowIso(), updatedAt: nowIso() },
    'habit log',
  )
  await db.logs.put(next)
}

// ---------------------------------------------------------------------------
// Journals
// ---------------------------------------------------------------------------

export interface UpsertJournalInput {
  entryDate: string
  mood: string
  note: string
  userId?: string | null
}

export async function getJournalByDate(entryDate: string): Promise<JournalEntry | null> {
  const row = await db.journals.where('entryDate').equals(entryDate).first()
  return row && !row.deletedAt ? row : null
}

export async function listJournals(includeDeleted = false): Promise<JournalEntry[]> {
  const rows = await db.journals.toArray()
  return (includeDeleted ? rows : rows.filter((row) => !row.deletedAt)).sort((a, b) =>
    a.entryDate.localeCompare(b.entryDate),
  )
}

export async function upsertJournal(input: UpsertJournalInput): Promise<JournalEntry> {
  const existing = await db.journals.where('entryDate').equals(input.entryDate).first()
  const timestamp = nowIso()

  const next = validateWith(
    journalEntrySchema,
    existing
      ? {
          ...existing,
          mood: input.mood,
          note: input.note,
          updatedAt: timestamp,
          deletedAt: null,
          userId: input.userId ?? existing.userId,
        }
      : {
          id: createId(),
          entryDate: input.entryDate,
          mood: input.mood,
          note: input.note,
          createdAt: timestamp,
          updatedAt: timestamp,
          deletedAt: null,
          userId: input.userId ?? null,
        },
    'journal entry',
  )

  await db.journals.put(next)
  return next
}

export async function deleteJournal(entryDate: string): Promise<void> {
  const existing = await db.journals.where('entryDate').equals(entryDate).first()
  if (!existing || existing.deletedAt) return
  const next = validateWith(
    journalEntrySchema,
    { ...existing, deletedAt: nowIso(), updatedAt: nowIso() },
    'journal entry',
  )
  await db.journals.put(next)
}

// ---------------------------------------------------------------------------
// Profile / settings
// ---------------------------------------------------------------------------

export function createDefaultProfile(): ProfileSettings {
  const timestamp = nowIso()
  return validateWith(
    profileSettingsSchema,
    {
      id: 'profile',
      nickname: '',
      timezone: 'Asia/Jakarta',
      theme: 'dark',
      soundEnabled: true,
      marathonStartDate: DEFAULT_MARATHON_START_DATE,
      createdAt: timestamp,
      updatedAt: timestamp,
      deletedAt: null,
      userId: null,
    },
    'profile settings',
  )
}

export async function getProfile(): Promise<ProfileSettings | null> {
  return (await db.settings.get('profile')) ?? null
}

/** Idempotent bootstrap: called on app start in Phase 2. */
export async function ensureProfile(): Promise<ProfileSettings> {
  const existing = await db.settings.get('profile')
  if (existing) return existing
  const profile = createDefaultProfile()
  await db.settings.put(profile)
  return profile
}

export interface ProfileUpdateInput {
  nickname?: string
  timezone?: string
  theme?: 'dark' | 'light'
  soundEnabled?: boolean
  marathonStartDate?: string
  userId?: string | null
}

export async function updateProfile(patch: ProfileUpdateInput): Promise<ProfileSettings> {
  const existing = (await db.settings.get('profile')) ?? createDefaultProfile()
  const next = validateWith(
    profileSettingsSchema,
    {
      ...existing,
      ...patch,
      id: 'profile',
      createdAt: existing.createdAt,
      updatedAt: nowIso(),
      deletedAt: null,
    },
    'profile settings',
  )
  await db.settings.put(next)
  return next
}

// ---------------------------------------------------------------------------
// Graduation gates
// ---------------------------------------------------------------------------

export async function listGates(includeDeleted = false): Promise<GateResult[]> {
  const rows = await db.gates.toArray()
  return includeDeleted ? rows : rows.filter((row) => !row.deletedAt)
}

export async function getGate(gateId: GateId): Promise<GateResult | null> {
  const row = await db.gates.where('gateId').equals(gateId).first()
  return row && !row.deletedAt ? row : null
}

/** Passing `null` clears the status (the MVP toggles it off on a second tap). */
export async function setGateStatus(
  gateId: GateId,
  status: GateStatus | null,
  note: string | null = null,
): Promise<GateResult | null> {
  const existing = await db.gates.where('gateId').equals(gateId).first()
  const timestamp = nowIso()

  if (status === null) {
    if (existing && !existing.deletedAt) {
      const cleared = validateWith(
        gateResultSchema,
        { ...existing, deletedAt: timestamp, updatedAt: timestamp },
        'gate result',
      )
      await db.gates.put(cleared)
    }
    return null
  }

  const next = validateWith(
    gateResultSchema,
    existing
      ? {
          ...existing,
          status,
          note,
          updatedAt: timestamp,
          deletedAt: null,
        }
      : {
          id: createId(),
          gateId,
          status,
          note,
          createdAt: timestamp,
          updatedAt: timestamp,
          deletedAt: null,
          userId: null,
        },
    'gate result',
  )
  await db.gates.put(next)
  return next
}

// ---------------------------------------------------------------------------
// Snapshot import/export (repositories are the only Dexie boundary)
// ---------------------------------------------------------------------------

export interface DataSnapshot {
  habits: Habit[]
  logs: HabitLog[]
  journals: JournalEntry[]
  settings: ProfileSettings | null
  gates: GateResult[]
}

export type ImportMode = 'merge' | 'replace'

export interface ApplySnapshotReport {
  mode: ImportMode
  habits: number
  logs: number
  journals: number
  gates: number
  settings: number
}

export async function readSnapshot(): Promise<DataSnapshot> {
  return db.transaction(
    'r',
    [db.habits, db.logs, db.journals, db.settings, db.gates],
    async () => ({
      habits: await db.habits.toArray(),
      logs: await db.logs.toArray(),
      journals: await db.journals.toArray(),
      settings: (await db.settings.get('profile')) ?? null,
      gates: await db.gates.toArray(),
    }),
  )
}

function validateSnapshot(snapshot: DataSnapshot): DataSnapshot {
  return {
    habits: snapshot.habits.map((row) => validateWith(habitSchema, row, 'habit')),
    logs: snapshot.logs.map((row) => validateWith(habitLogSchema, row, 'habit log')),
    journals: snapshot.journals.map((row) =>
      validateWith(journalEntrySchema, row, 'journal entry'),
    ),
    settings: snapshot.settings
      ? validateWith(profileSettingsSchema, snapshot.settings, 'profile settings')
      : null,
    gates: snapshot.gates.map((row) => validateWith(gateResultSchema, row, 'gate result')),
  }
}

/**
 * One transaction for the whole import. Either every row lands or nothing does.
 * Merge mode preserves rows already on the device and reuses existing ids for
 * unique keys (journal date, gate id, log habit+date).
 */
export async function applySnapshot(
  input: DataSnapshot,
  mode: ImportMode = 'merge',
): Promise<ApplySnapshotReport> {
  const snapshot = validateSnapshot(input)

  return db.transaction(
    'rw',
    [db.habits, db.logs, db.journals, db.settings, db.gates],
    async () => {
      if (mode === 'replace') {
        await Promise.all([
          db.habits.clear(),
          db.logs.clear(),
          db.journals.clear(),
          db.settings.clear(),
          db.gates.clear(),
        ])
      }

      let journals = snapshot.journals
      let gates = snapshot.gates
      let logs = snapshot.logs

      if (mode === 'merge') {
        const [existingJournals, existingGates, existingLogs] = await Promise.all([
          db.journals.toArray(),
          db.gates.toArray(),
          db.logs.toArray(),
        ])
        const journalByDate = new Map(existingJournals.map((row) => [row.entryDate, row]))
        const gateById = new Map(existingGates.map((row) => [row.gateId, row]))
        const logByKey = new Map(existingLogs.map((row) => [`${row.habitId}|${row.logDate}`, row]))

        journals = journals.map((row) => {
          const existing = journalByDate.get(row.entryDate)
          return existing ? { ...row, id: existing.id, createdAt: existing.createdAt } : row
        })
        gates = gates.map((row) => {
          const existing = gateById.get(row.gateId)
          return existing ? { ...row, id: existing.id, createdAt: existing.createdAt } : row
        })
        logs = logs.map((row) => {
          const existing = logByKey.get(`${row.habitId}|${row.logDate}`)
          return existing ? { ...row, id: existing.id, createdAt: existing.createdAt } : row
        })
      }

      await Promise.all([
        db.habits.bulkPut(snapshot.habits),
        db.logs.bulkPut(logs),
        db.journals.bulkPut(journals),
        db.gates.bulkPut(gates),
      ])
      if (snapshot.settings) {
        await db.settings.put(snapshot.settings)
      }

      return {
        mode,
        habits: snapshot.habits.length,
        logs: logs.length,
        journals: journals.length,
        gates: gates.length,
        settings: snapshot.settings ? 1 : 0,
      }
    },
  )
}

/** Used by tests and Settings "danger zone" in Phase 2. */
export async function clearAllData(): Promise<void> {
  await db.transaction('rw', [db.habits, db.logs, db.journals, db.settings, db.gates], async () => {
    await Promise.all([
      clearTable(db.habits),
      clearTable(db.logs),
      clearTable(db.journals),
      clearTable(db.settings),
      clearTable(db.gates),
    ])
  })
}

async function clearTable(table: Table): Promise<void> {
  await table.clear()
}
