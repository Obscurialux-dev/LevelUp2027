import type { DateKey } from '@/lib/date'
import type { LogStatus } from './schemas'

export type EffectiveLogStatus = LogStatus | 'none'

export interface NormalizedLog {
  status: EffectiveLogStatus
  count: number
  target: number
}

export type RawLogEntry =
  | string
  | {
      status?: unknown
      count?: unknown
    }
  | null
  | undefined

export type LogIndex = Record<string, Record<string, RawLogEntry>>

export interface HabitLogLike {
  habitId: string
  logDate: string
  status: string
  count: number
}

const LOG_STATUSES = new Set<string>(['done', 'skipped', 'missed', 'none'])

export function isLogStatus(value: unknown): value is LogStatus {
  return typeof value === 'string' && LOG_STATUSES.has(value)
}

export function normalizeTarget(value: unknown): number {
  const numeric = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(numeric) || numeric < 1) return 1
  return Math.floor(numeric)
}

/**
 * MVP-compatible normalization:
 * - bare string "done" gets the habit target as count
 * - missing / unknown entries become `{ status: 'none', count: 0 }`
 */
export function normalizeLog(raw: RawLogEntry, targetValue: unknown): NormalizedLog {
  const target = normalizeTarget(targetValue)

  if (raw === null || raw === undefined) {
    return { status: 'none', count: 0, target }
  }

  if (typeof raw === 'string') {
    const status = isLogStatus(raw) ? raw : 'none'
    return { status, count: status === 'done' ? target : 0, target }
  }

  const status = isLogStatus(raw.status) ? raw.status : 'none'
  const countValue = typeof raw.count === 'number' ? raw.count : Number(raw.count)
  const count = Number.isFinite(countValue) && countValue > 0 ? Math.floor(countValue) : 0
  return { status, count, target }
}

export function getHabitLog(
  logs: LogIndex,
  dateKey: DateKey,
  habitId: string,
  target: unknown = 1,
): NormalizedLog {
  return normalizeLog(logs[dateKey]?.[habitId], target)
}

/** Convert persisted rows into the map shape the MVP logic used. */
export function habitLogsToIndex(logs: readonly HabitLogLike[]): LogIndex {
  const index: LogIndex = {}
  for (const log of logs) {
    const bucket = (index[log.logDate] ??= {})
    bucket[log.habitId] = { status: log.status, count: log.count }
  }
  return index
}

export function hasLog(logs: LogIndex, dateKey: DateKey, habitId: string): boolean {
  return getHabitLog(logs, dateKey, habitId).status !== 'none'
}

export function isDayFullyLogged(
  logs: LogIndex,
  dateKey: DateKey,
  habitIds: readonly string[],
): boolean {
  return habitIds.every((habitId) => hasLog(logs, dateKey, habitId))
}

export function countDone(
  logs: LogIndex,
  dateKey: DateKey,
  habits: readonly { id: string; target: number }[],
): number {
  return habits.reduce(
    (total, habit) =>
      total + (getHabitLog(logs, dateKey, habit.id, habit.target).status === 'done' ? 1 : 0),
    0,
  )
}
