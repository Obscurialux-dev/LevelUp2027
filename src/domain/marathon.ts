import {
  addDays,
  diffCalendarDays,
  formatLongDateId,
  formatWeekRangeId,
  isValidDateKey,
} from '@/lib/date'
import type { DateKey } from '@/lib/date'
import type { HabitColor, HabitTimeOfDay } from './schemas'
import { MARATHON_PLAN_24W } from './data/marathonPlan'
import { GRADUATION_GATES } from './data/gates'

export const DEFAULT_MARATHON_START_DATE: DateKey = '2026-11-30'
export const MARATHON_TOTAL_WEEKS = 24
export const RACE_DAY_OFFSET = MARATHON_TOTAL_WEEKS * 7 - 1

export type MarathonWeek = (typeof MARATHON_PLAN_24W)[number]
export type MarathonPhaseName = MarathonWeek['phase']
export type GraduationGate = (typeof GRADUATION_GATES)[number]

function assertWeek(week: number): void {
  if (!Number.isInteger(week) || week < 1 || week > MARATHON_TOTAL_WEEKS) {
    throw new RangeError(`Week must be between 1 and ${MARATHON_TOTAL_WEEKS}`)
  }
}

export function getPlanWeek(week: number): MarathonWeek {
  const item = MARATHON_PLAN_24W.find((entry) => entry.week === week)
  if (!item) {
    throw new RangeError(`Week must be between 1 and ${MARATHON_TOTAL_WEEKS}`)
  }
  return item
}

export function clampWeek(week: number): number {
  if (!Number.isFinite(week)) return 1
  return Math.max(1, Math.min(MARATHON_TOTAL_WEEKS, Math.floor(week)))
}

export function getWeekDateRange(
  startDate: DateKey,
  week: number,
): { start: DateKey; end: DateKey } {
  assertWeek(week)
  if (!isValidDateKey(startDate)) {
    throw new RangeError(`Invalid marathon start date: ${startDate}`)
  }
  const start = addDays(startDate, (week - 1) * 7)
  return { start, end: addDays(start, 6) }
}

/** "30 Nov – 6 Des", computed instead of using the MVP's hardcoded strings. */
export function getWeekDateLabel(startDate: DateKey, week: number): string {
  const { start, end } = getWeekDateRange(startDate, week)
  return formatWeekRangeId(start, end)
}

export function getRaceDate(startDate: DateKey): DateKey {
  return addDays(startDate, RACE_DAY_OFFSET)
}

export function getRaceDateLabel(startDate: DateKey): string {
  return formatLongDateId(getRaceDate(startDate))
}

export type PlanStatus = 'upcoming' | 'active' | 'finished'

export interface MarathonProgress {
  status: PlanStatus
  /** Clamped 1–24 so callers always have a renderable week. */
  week: number
  daysSinceStart: number
  raceDate: DateKey
}

/**
 * Calendar-based progress (DECISIONS D-09/D-32): no millisecond subtraction,
 * clamped during the plan, and an explicit finished state after race day.
 */
export function getMarathonProgress(
  today: DateKey,
  startDate: DateKey = DEFAULT_MARATHON_START_DATE,
): MarathonProgress {
  if (!isValidDateKey(today) || !isValidDateKey(startDate)) {
    throw new RangeError('getMarathonProgress expects valid date keys')
  }

  const daysSinceStart = diffCalendarDays(today, startDate)
  const raceDate = getRaceDate(startDate)

  if (daysSinceStart < 0) {
    return { status: 'upcoming', week: 1, daysSinceStart, raceDate }
  }
  if (today > raceDate) {
    return { status: 'finished', week: MARATHON_TOTAL_WEEKS, daysSinceStart, raceDate }
  }

  return {
    status: 'active',
    week: clampWeek(Math.floor(daysSinceStart / 7) + 1),
    daysSinceStart,
    raceDate,
  }
}

/** MVP-compatible helper: always returns a safe 1–24 week number. */
export function getComputedMarathonWeek(
  today: DateKey,
  startDate: DateKey = DEFAULT_MARATHON_START_DATE,
): number {
  return getMarathonProgress(today, startDate).week
}

export interface PlanPhaseGroup {
  /** Group label, e.g. "Taper / Race Week" — derived, not hardcoded. */
  phase: string
  title: string
  startWeek: number
  endWeek: number
  weeks: readonly MarathonWeek[]
}

/** Derive phase accordions from the plan instead of duplicating hardcoded slices. */
export function getPlanPhases(): PlanPhaseGroup[] {
  const groupKey = (phase: string): string => phase.split('•')[0]?.trim() ?? phase
  const label = (phase: string): string => phase.split('•').at(-1)?.trim() ?? phase

  const grouped = new Map<string, { labels: string[]; weeks: MarathonWeek[] }>()

  for (const week of MARATHON_PLAN_24W) {
    const key = groupKey(week.phase)
    const existing = grouped.get(key)
    if (existing) {
      existing.weeks.push(week)
      const nextLabel = label(week.phase)
      if (!existing.labels.includes(nextLabel)) existing.labels.push(nextLabel)
    } else {
      grouped.set(key, { labels: [label(week.phase)], weeks: [week] })
    }
  }

  return [...grouped.values()].map((group) => {
    const first = group.weeks[0]
    const last = group.weeks.at(-1)
    if (!first || !last) {
      throw new Error('Marathon plan phase group cannot be empty')
    }
    return {
      phase: group.labels.join(' / '),
      title: group.labels.join(' / '),
      startWeek: first.week,
      endWeek: last.week,
      weeks: group.weeks,
    }
  })
}

/** Run days: Tue/Thu/Sun in the foundation phase, Tue/Thu/Sat/Sun afterwards. */
export function getRunDaysForWeek(week: number): number[] {
  assertWeek(week)
  return week <= 8 ? [2, 4, 0] : [2, 4, 6, 0]
}

export function getLongRunSession(week: number): { day: string; label: string } {
  const plan = getPlanWeek(week)
  return plan.sessions.find((session) => session.day === 'Minggu') ?? plan.sessions[0]
}

/** Same title pattern as `syncWeekHabitsToTracker` in the MVP. */
export function getMarathonRunHabitTitle(week: number): string {
  const longRun = getLongRunSession(week)
  return `Lari Plan Mgg ${week} (${longRun.label.replace('Long Run: ', '')})`
}

export interface MarathonHabitInput {
  name: string
  timeOfDay: HabitTimeOfDay
  reminder: string
  color: HabitColor
  icon: string
  days: number[]
  target: number
  unit: string
  createdOn: DateKey
  kind: 'marathon_run'
}

/** Fields for the canonical run habit. The repository owns ids and timestamps. */
export function getMarathonRunHabitInput(week: number, createdOn: DateKey): MarathonHabitInput {
  return {
    name: getMarathonRunHabitTitle(week),
    timeOfDay: 'pagi',
    reminder: '06:00',
    color: 'emerald',
    icon: '🏃',
    days: getRunDaysForWeek(week),
    target: 1,
    unit: 'sesi',
    createdOn,
    kind: 'marathon_run',
  }
}

export function getGateForWeek(week: number): GraduationGate | null {
  return GRADUATION_GATES.find((gate) => gate.week === week) ?? null
}

export function getGateById(id: string): GraduationGate | null {
  return GRADUATION_GATES.find((gate) => gate.id === id) ?? null
}

export { MARATHON_PLAN_24W, GRADUATION_GATES }
