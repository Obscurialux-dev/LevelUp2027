import { isValidDateKey, parseDateKey } from '@/lib/date'
import type { DateKey } from '@/lib/date'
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
  ProfileSettings,
} from './schemas'
import {
  GATE_IDS,
  GATE_STATUSES,
  HABIT_COLORS,
  HABIT_KINDS,
  HABIT_TIME_OF_DAY,
  LOG_STATUSES,
} from './schemas'
import { DEFAULT_MARATHON_START_DATE } from './marathon'
import { DEFAULT_HABIT_COLOR, DEFAULT_HABIT_ICON, DEFAULT_REMINDER } from './data/colors'

export interface LegacyRowIssue {
  row: string
  reason: string
}

export interface LegacyParseResult {
  habits: Habit[]
  logs: HabitLog[]
  journals: JournalEntry[]
  gates: GateResult[]
  profile: ProfileSettings
  warnings: string[]
  skipped: LegacyRowIssue[]
}

export interface LegacyParseOptions {
  now?: Date
  generateId?: () => string
  timezone?: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function asString(value: unknown): string | null {
  return typeof value === 'string' ? value : null
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const numeric = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(numeric)) return fallback
  return Math.max(min, Math.min(max, Math.floor(numeric)))
}

function isOneOf<T extends string>(value: unknown, options: readonly T[]): value is T {
  return typeof value === 'string' && (options as readonly string[]).includes(value)
}

function normalizeTimeOfDay(value: unknown): HabitTimeOfDay | null {
  if (typeof value !== 'string') return null
  const lowered = value.toLowerCase()
  return isOneOf(lowered, HABIT_TIME_OF_DAY) ? lowered : null
}

function normalizeDays(value: unknown): number[] | null {
  if (!Array.isArray(value) || value.length === 0) return null
  const days = new Set<number>()
  for (const item of value) {
    const numeric = typeof item === 'number' ? item : Number(item)
    if (!Number.isInteger(numeric) || numeric < 0 || numeric > 6) return null
    days.add(numeric)
  }
  return days.size > 0 ? [...days].sort((a, b) => a - b) : null
}

function normalizeColor(value: unknown): HabitColor {
  return isOneOf(value, HABIT_COLORS) ? value : DEFAULT_HABIT_COLOR
}

function normalizeKind(raw: Record<string, unknown>, warnings: string[], row: string): HabitKind {
  const flags: HabitKind[] = []
  if (raw['isMarathonRun'] === true) flags.push('marathon_run')
  if (raw['isStrengthA'] === true) flags.push('strength_a')
  if (raw['isStrengthB'] === true) flags.push('strength_b')

  if (flags.length > 1) {
    warnings.push(`${row}: beberapa flag terisi, memakai ${flags[0]}`)
  }
  if (flags[0]) return flags[0]

  return isOneOf(raw['kind'], HABIT_KINDS) ? raw['kind'] : 'custom'
}

function dateKeyToMidnightIso(key: DateKey): string {
  return parseDateKey(key).toISOString()
}

function createProfile(
  state: Record<string, unknown>,
  nowIso: string,
  timezone: string,
): ProfileSettings {
  const nickname = asString(state['nickname']) ?? ''
  const theme = state['theme'] === 'light' ? 'light' : 'dark'
  const soundEnabled = typeof state['soundEnabled'] === 'boolean' ? state['soundEnabled'] : true
  const rawStart = asString(state['marathonStartDate'])
  const marathonStartDate =
    rawStart && isValidDateKey(rawStart) ? rawStart : DEFAULT_MARATHON_START_DATE

  return {
    id: 'profile',
    nickname: nickname.slice(0, 25),
    timezone,
    theme,
    soundEnabled,
    marathonStartDate,
    createdAt: nowIso,
    updatedAt: nowIso,
    deletedAt: null,
    userId: null,
  }
}

/**
 * Tolerant mapper for `localStorage['levelup2027.v1']`.
 *
 * It never throws for corrupt input: bad habits/rows are recorded in `skipped`
 * with a reason and the rest is still imported. Missing `days` or an invalid
 * `createdAt` rejects that habit (never silently schedule it, DECISIONS D-28).
 */
export function parseLegacyState(
  input: unknown,
  options: LegacyParseOptions = {},
): LegacyParseResult {
  const now = options.now ?? new Date()
  const nowIso = now.toISOString()
  const generateId = options.generateId ?? (() => globalThis.crypto.randomUUID())
  const timezone = options.timezone ?? 'Asia/Jakarta'

  const warnings: string[] = []
  const skipped: LegacyRowIssue[] = []
  const habits: Habit[] = []
  const logs: HabitLog[] = []
  const journals: JournalEntry[] = []
  const gates: GateResult[] = []

  let parsed: unknown = input
  if (typeof input === 'string') {
    try {
      parsed = JSON.parse(input)
    } catch {
      return {
        habits,
        logs,
        journals,
        gates,
        profile: createProfile({}, nowIso, timezone),
        warnings: ['Payload bukan JSON yang valid.'],
        skipped: [{ row: 'payload', reason: 'JSON tidak valid' }],
      }
    }
  }

  if (!isRecord(parsed)) {
    return {
      habits,
      logs,
      journals,
      gates,
      profile: createProfile({}, nowIso, timezone),
      warnings: ['Payload bukan objek state MVP.'],
      skipped: [{ row: 'payload', reason: 'Bukan objek' }],
    }
  }

  const state = parsed
  const rawHabits = Array.isArray(state['habits']) ? state['habits'] : []
  const habitIdMap = new Map<string, string>()
  const habitTargets = new Map<string, number>()

  rawHabits.forEach((rawHabit, index) => {
    const row = `habits[${index}]`
    if (!isRecord(rawHabit)) {
      skipped.push({ row, reason: 'Bukan objek' })
      return
    }

    const name = asString(rawHabit['name'])?.trim()
    if (!name) {
      skipped.push({ row, reason: 'Nama kosong' })
      return
    }

    const days = normalizeDays(rawHabit['days'])
    if (!days) {
      skipped.push({ row, reason: 'Hari jadwal tidak valid' })
      return
    }

    const rawCreatedOn = asString(rawHabit['createdOn']) ?? asString(rawHabit['createdAt'])
    if (!rawCreatedOn || !isValidDateKey(rawCreatedOn)) {
      skipped.push({ row, reason: 'Tanggal dibuat tidak valid' })
      return
    }

    const legacyId = asString(rawHabit['id'])
    if (legacyId && habitIdMap.has(legacyId)) {
      skipped.push({ row, reason: `Id duplikat: ${legacyId}` })
      return
    }

    const id =
      legacyId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(legacyId)
        ? legacyId
        : generateId()

    const rawTimeOfDay = normalizeTimeOfDay(rawHabit['timeOfDay'])
    if (!rawTimeOfDay) {
      warnings.push(`${row}: kelompok waktu tidak valid, memakai pagi`)
    }

    const rawReminder = asString(rawHabit['reminder'])
    const reminder =
      rawReminder && /^([01]\d|2[0-3]):[0-5]\d$/.test(rawReminder) ? rawReminder : DEFAULT_REMINDER
    if (rawReminder && reminder !== rawReminder) {
      warnings.push(`${row}: waktu pengingat tidak valid, memakai ${reminder}`)
    }

    const target = clampInt(rawHabit['target'], 1, 100, 1)
    const unit = (asString(rawHabit['unit']) ?? '').slice(0, 20)
    const icon =
      (asString(rawHabit['icon']) ?? DEFAULT_HABIT_ICON).slice(0, 16) || DEFAULT_HABIT_ICON

    habits.push({
      id,
      name: name.slice(0, 80),
      timeOfDay: rawTimeOfDay ?? 'pagi',
      reminder,
      color: normalizeColor(rawHabit['color']),
      icon,
      days,
      target,
      unit,
      createdOn: rawCreatedOn,
      kind: normalizeKind(rawHabit, warnings, row),
      templateId: null,
      archivedAt: null,
      createdAt: dateKeyToMidnightIso(rawCreatedOn),
      updatedAt: nowIso,
      deletedAt: null,
      userId: null,
    })

    if (legacyId) {
      habitIdMap.set(legacyId, id)
      habitTargets.set(legacyId, target)
    }
  })

  const rawLogs = isRecord(state['logs']) ? state['logs'] : {}
  const seenLogs = new Set<string>()

  for (const [dateKey, rawBucket] of Object.entries(rawLogs)) {
    if (!isValidDateKey(dateKey)) {
      skipped.push({ row: `logs.${dateKey}`, reason: 'Tanggal log tidak valid' })
      continue
    }
    if (!isRecord(rawBucket)) {
      skipped.push({ row: `logs.${dateKey}`, reason: 'Bucket log tidak valid' })
      continue
    }

    for (const [legacyHabitId, rawEntry] of Object.entries(rawBucket)) {
      const row = `logs.${dateKey}.${legacyHabitId}`
      const habitId = habitIdMap.get(legacyHabitId)
      if (!habitId) {
        skipped.push({ row, reason: 'Habit tidak ditemukan' })
        continue
      }

      const rawStatus =
        typeof rawEntry === 'string' ? rawEntry : isRecord(rawEntry) ? rawEntry['status'] : null
      if (!isOneOf(rawStatus, LOG_STATUSES)) {
        skipped.push({ row, reason: 'Status log tidak valid' })
        continue
      }

      const target = habitTargets.get(legacyHabitId) ?? 1
      let count = 0
      if (rawStatus === 'done') {
        if (typeof rawEntry === 'string') {
          count = target
        } else if (isRecord(rawEntry)) {
          count = clampInt(rawEntry['count'], 0, 100_000, 0)
        }
      }

      const uniqueKey = `${habitId}|${dateKey}`
      if (seenLogs.has(uniqueKey)) {
        skipped.push({ row, reason: 'Log duplikat' })
        continue
      }
      seenLogs.add(uniqueKey)

      logs.push({
        id: generateId(),
        habitId,
        logDate: dateKey,
        status: rawStatus,
        count,
        createdAt: nowIso,
        updatedAt: nowIso,
        deletedAt: null,
        userId: null,
      })
    }
  }

  const rawJournals = isRecord(state['journals']) ? state['journals'] : {}
  for (const [dateKey, rawEntry] of Object.entries(rawJournals)) {
    if (!isValidDateKey(dateKey)) {
      skipped.push({ row: `journals.${dateKey}`, reason: 'Tanggal jurnal tidak valid' })
      continue
    }

    const note =
      typeof rawEntry === 'string'
        ? rawEntry.trim()
        : isRecord(rawEntry)
          ? (asString(rawEntry['note']) ?? '').trim()
          : ''
    if (!note) {
      skipped.push({ row: `journals.${dateKey}`, reason: 'Catatan kosong' })
      continue
    }

    const mood = isRecord(rawEntry) ? (asString(rawEntry['mood']) ?? '🔥') : '🔥'
    journals.push({
      id: generateId(),
      entryDate: dateKey,
      mood: mood.slice(0, 16),
      note: note.slice(0, 4000),
      createdAt: nowIso,
      updatedAt: nowIso,
      deletedAt: null,
      userId: null,
    })
  }

  const rawGates = isRecord(state['gateStatuses']) ? state['gateStatuses'] : {}
  for (const gateId of GATE_IDS) {
    const rawStatus = rawGates[gateId]
    if (!isOneOf(rawStatus, GATE_STATUSES)) continue
    gates.push({
      id: generateId(),
      gateId: gateId as GateId,
      status: rawStatus as GateStatus,
      note: null,
      createdAt: nowIso,
      updatedAt: nowIso,
      deletedAt: null,
      userId: null,
    })
  }

  if (rawHabits.length > 0 && habits.length === 0) {
    warnings.push('Semua habit ditolak; periksa laporan baris yang dilewati.')
  }
  if (logs.length === 0 && Object.keys(rawLogs).length > 0) {
    warnings.push('Tidak ada log yang bisa dipetakan ke habit yang valid.')
  }

  return {
    habits,
    logs,
    journals,
    gates,
    profile: createProfile(state, nowIso, timezone),
    warnings,
    skipped,
  }
}
