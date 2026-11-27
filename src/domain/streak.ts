import { addDays, isValidDateKey } from '@/lib/date'
import type { DateKey } from '@/lib/date'
import type { LogIndex } from './logs'
import { getHabitLog } from './logs'
import type { ScheduledHabit } from './schemas'
import { isScheduledOn } from './scheduling'

/**
 * Current streak: walk backwards from today over scheduled days only.
 * `done` +1, `skipped` is neutral, an unlogged today does not break, anything
 * else breaks. The walk stops at `createdOn` (no arbitrary 730-day cap).
 */
export function calculateHabitStreak(
  habit: ScheduledHabit,
  logs: LogIndex,
  today: DateKey,
): number {
  if (!isValidDateKey(habit.createdOn) || today < habit.createdOn) return 0

  let streak = 0
  let cursor = today

  while (cursor >= habit.createdOn) {
    if (isScheduledOn(habit, cursor)) {
      const log = getHabitLog(logs, cursor, habit.id)
      if (log.status === 'done') {
        streak += 1
      } else if (log.status === 'skipped') {
        // Neutral: does not add to or break the streak.
      } else if (cursor === today && log.status === 'none') {
        // Today is not over yet.
      } else {
        break
      }
    }
    cursor = addDays(cursor, -1)
  }

  return streak
}

/** Longest run of `done` scheduled days, with skipped days neutral. */
export function calculateBestStreak(habit: ScheduledHabit, logs: LogIndex, today: DateKey): number {
  if (!isValidDateKey(habit.createdOn) || today < habit.createdOn) return 0

  let best = 0
  let current = 0
  let cursor = habit.createdOn

  while (cursor <= today) {
    if (isScheduledOn(habit, cursor)) {
      const log = getHabitLog(logs, cursor, habit.id)
      if (log.status === 'done') {
        current += 1
        best = Math.max(best, current)
      } else if (log.status === 'skipped') {
        // Neutral.
      } else if (cursor === today && log.status === 'none') {
        // Today is not over yet.
      } else {
        current = 0
      }
    }
    cursor = addDays(cursor, 1)
  }

  return best
}

export function calculateGlobalBestStreak(
  habits: readonly ScheduledHabit[],
  logs: LogIndex,
  today: DateKey,
): number {
  return habits.reduce((best, habit) => Math.max(best, calculateBestStreak(habit, logs, today)), 0)
}

export function calculateGlobalCurrentStreak(
  habits: readonly ScheduledHabit[],
  logs: LogIndex,
  today: DateKey,
): number {
  return habits.reduce((best, habit) => Math.max(best, calculateHabitStreak(habit, logs, today)), 0)
}
