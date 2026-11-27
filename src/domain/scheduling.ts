import { weekday } from '@/lib/date'
import type { DateKey } from '@/lib/date'
import type { ScheduledHabit } from './schemas'

/**
 * A habit is scheduled on date D iff D >= createdOn and the weekday of D is in
 * `days`. Weekday numbering matches the MVP: 0 = Sunday … 6 = Saturday.
 */
export function isScheduledOn(habit: ScheduledHabit, dateKey: DateKey): boolean {
  if (dateKey < habit.createdOn) return false
  return habit.days.includes(weekday(dateKey))
}

export function scheduledHabitsOn<T extends ScheduledHabit>(
  habits: readonly T[],
  dateKey: DateKey,
): T[] {
  return habits.filter((habit) => isScheduledOn(habit, dateKey))
}

/** Habits visible to domain calculations: archived stays, soft-deleted does not. */
export function activeForCalculations<T extends ScheduledHabit>(habits: readonly T[]): T[] {
  return habits.filter((habit) => !habit.deletedAt)
}

export function dedupeDays(days: readonly number[]): number[] {
  const unique = new Set<number>()
  for (const day of days) {
    if (Number.isInteger(day) && day >= 0 && day <= 6) {
      unique.add(day)
    }
  }
  return [...unique].sort((a, b) => a - b)
}

export function isEveryday(days: readonly number[]): boolean {
  return days.length === 7 && new Set(days).size === 7
}
