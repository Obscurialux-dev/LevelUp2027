import { isValidDateKey } from '@/lib/date'
import type { DateKey } from '@/lib/date'
import type { LogIndex } from './logs'
import { getHabitLog } from './logs'
import type { Rank } from './ranks'
import { getRankForLevel } from './ranks'
import type { ScheduledHabit } from './schemas'
import { activeForCalculations, isScheduledOn } from './scheduling'

export const XP_PER_DONE_LOG = 10
export const XP_PER_PERFECT_DAY = 25
export const XP_PER_LEVEL = 100

export interface XpHabit extends ScheduledHabit {
  target: number
}

export interface XpResult {
  xp: number
  level: number
  rank: Rank
  doneLogs: number
  perfectDays: number
}

export function levelFromXp(xp: number): number {
  const safeXp = Number.isFinite(xp) ? Math.max(0, xp) : 0
  return Math.floor(safeXp / XP_PER_LEVEL) + 1
}

export function xpProgress(xp: number): { current: number; needed: number; percent: number } {
  const safeXp = Number.isFinite(xp) ? Math.max(0, Math.floor(xp)) : 0
  const current = safeXp % XP_PER_LEVEL
  return {
    current,
    needed: XP_PER_LEVEL,
    percent: Math.round((current / XP_PER_LEVEL) * 100),
  }
}

/**
 * XP is always derived: 10 per done log + 25 per perfect day.
 *
 * Deliberate deviations from the MVP (see docs/DECISIONS.md D-06):
 * - only habits scheduled on the date contribute;
 * - archived habits still contribute (archiving never lowers XP);
 * - soft-deleted habits do not contribute.
 */
export function calculateXp(habits: readonly XpHabit[], logs: LogIndex, today?: DateKey): XpResult {
  const considered = activeForCalculations(habits)
  const dateKeys = Object.keys(logs).filter(isValidDateKey)

  let doneLogs = 0
  let perfectDays = 0

  for (const dateKey of dateKeys) {
    if (today !== undefined && dateKey > today) continue

    const scheduled = considered.filter((habit) => isScheduledOn(habit, dateKey))
    if (scheduled.length === 0) continue

    let doneOnDay = 0
    for (const habit of scheduled) {
      if (getHabitLog(logs, dateKey, habit.id, habit.target).status === 'done') {
        doneOnDay += 1
      }
    }

    doneLogs += doneOnDay
    if (doneOnDay === scheduled.length) {
      perfectDays += 1
    }
  }

  const xp = doneLogs * XP_PER_DONE_LOG + perfectDays * XP_PER_PERFECT_DAY
  const level = levelFromXp(xp)

  return {
    xp,
    level,
    rank: getRankForLevel(level),
    doneLogs,
    perfectDays,
  }
}
