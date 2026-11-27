import { addDays, startOfWeek, weekday, WEEKDAYS_SHORT_ID } from '@/lib/date'
import type { DateKey } from '@/lib/date'
import type { LogIndex } from './logs'
import { getHabitLog, hasLog } from './logs'
import type { ScheduledHabit } from './schemas'
import { activeForCalculations, isScheduledOn } from './scheduling'
import { calculateBestStreak, calculateHabitStreak } from './streak'

export interface StatsHabit extends ScheduledHabit {
  target: number
  name?: string
  icon?: string
}

export type HeatmapState =
  'future' | 'no-target' | 'miss' | 'skipped' | 'partial' | 'complete' | 'in-progress'

export interface HeatmapCell {
  dateKey: DateKey
  isToday: boolean
  isFuture: boolean
  scheduledCount: number
  doneCount: number
  skippedCount: number
  activeTarget: number
  ratio: number
  state: HeatmapState
}

export interface CompletionSummary {
  rate: number
  done: number
  total: number
  days: number
}

export interface HabitStats extends CompletionSummary {
  habitId: string
  currentStreak: number
  bestStreak: number
}

export interface WeeklyBar {
  dateKey: DateKey
  label: string
  done: number
  scheduled: number
  percent: number
  isToday: boolean
}

function isOpenDay(
  logs: LogIndex,
  dateKey: DateKey,
  today: DateKey,
  scheduled: readonly StatsHabit[],
): boolean {
  return dateKey === today && scheduled.some((habit) => !hasLog(logs, dateKey, habit.id))
}

/**
 * 13-week heatmap (Monday columns, Sunday rows). Today that is not fully
 * logged renders as "in-progress" instead of a red miss (DECISIONS D-20).
 */
export function buildHeatmap(
  habits: readonly StatsHabit[],
  logs: LogIndex,
  today: DateKey,
  weeks = 13,
): HeatmapCell[] {
  if (!Number.isInteger(weeks) || weeks < 1) {
    throw new RangeError('weeks must be a positive integer')
  }

  const considered = activeForCalculations(habits)
  const currentMonday = startOfWeek(today, 1)
  const startMonday = addDays(currentMonday, -(weeks - 1) * 7)
  const cells: HeatmapCell[] = []

  for (let offset = 0; offset < weeks * 7; offset += 1) {
    const dateKey = addDays(startMonday, offset)
    const isFuture = dateKey > today
    const isToday = dateKey === today
    const scheduled = considered.filter((habit) => isScheduledOn(habit, dateKey))

    if (isFuture) {
      cells.push({
        dateKey,
        isToday,
        isFuture,
        scheduledCount: 0,
        doneCount: 0,
        skippedCount: 0,
        activeTarget: 0,
        ratio: 0,
        state: 'future',
      })
      continue
    }

    const doneCount = scheduled.filter(
      (habit) => getHabitLog(logs, dateKey, habit.id, habit.target).status === 'done',
    ).length
    const skippedCount = scheduled.filter(
      (habit) => getHabitLog(logs, dateKey, habit.id, habit.target).status === 'skipped',
    ).length
    const activeTarget = scheduled.length - skippedCount
    const ratio = activeTarget === 0 ? 0 : doneCount / activeTarget

    let state: HeatmapState
    if (scheduled.length === 0) {
      state = 'no-target'
    } else if (isOpenDay(logs, dateKey, today, scheduled)) {
      state = 'in-progress'
    } else if (activeTarget === 0) {
      state = 'skipped'
    } else if (doneCount === 0) {
      state = 'miss'
    } else if (doneCount >= activeTarget) {
      state = 'complete'
    } else {
      state = 'partial'
    }

    cells.push({
      dateKey,
      isToday,
      isFuture,
      scheduledCount: scheduled.length,
      doneCount,
      skippedCount,
      activeTarget,
      ratio,
      state,
    })
  }

  return cells
}

/**
 * Completion rate over the last N days. Skipped habits leave the denominator.
 * Today is excluded until every scheduled habit has a log, so a morning check-in
 * does not show a false 0% (DECISIONS D-20).
 */
export function calculateCompletionRate(
  habits: readonly StatsHabit[],
  logs: LogIndex,
  today: DateKey,
  days = 30,
): CompletionSummary {
  if (!Number.isInteger(days) || days < 1) {
    throw new RangeError('days must be a positive integer')
  }

  const considered = activeForCalculations(habits)
  let done = 0
  let total = 0

  for (let offset = 0; offset < days; offset += 1) {
    const dateKey = addDays(today, -offset)
    const scheduled = considered.filter((habit) => isScheduledOn(habit, dateKey))
    if (scheduled.length === 0) continue
    if (isOpenDay(logs, dateKey, today, scheduled)) continue

    for (const habit of scheduled) {
      const log = getHabitLog(logs, dateKey, habit.id, habit.target)
      if (log.status === 'skipped') continue
      total += 1
      if (log.status === 'done') done += 1
    }
  }

  return {
    rate: total === 0 ? 0 : Math.round((done / total) * 100),
    done,
    total,
    days,
  }
}

export function calculateHabitStats(
  habit: StatsHabit,
  logs: LogIndex,
  today: DateKey,
  days = 30,
): HabitStats {
  if (!Number.isInteger(days) || days < 1) {
    throw new RangeError('days must be a positive integer')
  }

  let done = 0
  let total = 0

  for (let offset = 0; offset < days; offset += 1) {
    const dateKey = addDays(today, -offset)
    if (!isScheduledOn(habit, dateKey)) continue
    const log = getHabitLog(logs, dateKey, habit.id, habit.target)

    if (dateKey === today && log.status === 'none') continue
    if (log.status === 'skipped') continue

    total += 1
    if (log.status === 'done') done += 1
  }

  return {
    habitId: habit.id,
    rate: total === 0 ? 0 : Math.round((done / total) * 100),
    done,
    total,
    days,
    currentStreak: calculateHabitStreak(habit, logs, today),
    bestStreak: calculateBestStreak(habit, logs, today),
  }
}

/** Seven-day bar chart data, Sunday-first labels like the MVP. */
export function buildWeeklyBars(
  habits: readonly StatsHabit[],
  logs: LogIndex,
  today: DateKey,
): WeeklyBar[] {
  const considered = activeForCalculations(habits)
  const bars: WeeklyBar[] = []

  for (let offset = 6; offset >= 0; offset -= 1) {
    const dateKey = addDays(today, -offset)
    const scheduled = considered.filter((habit) => isScheduledOn(habit, dateKey))
    const done = scheduled.filter(
      (habit) => getHabitLog(logs, dateKey, habit.id, habit.target).status === 'done',
    ).length

    bars.push({
      dateKey,
      label: WEEKDAYS_SHORT_ID[weekday(dateKey)] ?? '',
      done,
      scheduled: scheduled.length,
      percent: scheduled.length === 0 ? 0 : Math.round((done / scheduled.length) * 100),
      isToday: dateKey === today,
    })
  }

  return bars
}
