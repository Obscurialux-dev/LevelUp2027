import { useLiveQuery } from 'dexie-react-hooks'
import type { GateResult, Habit, HabitLog, JournalEntry, ProfileSettings } from '@/domain/schemas'
import type { HabitListOptions } from './repositories'
import {
  listGates,
  listHabits,
  listJournals,
  listLogsBetween,
  listLogsForDate,
  getProfile,
} from './repositories'

/**
 * Live queries for the UI. Hooks read through repositories so no component
 * ever imports Dexie directly.
 */
export function useHabits(options: HabitListOptions = {}): Habit[] {
  return useLiveQuery(
    () => listHabits(options),
    [options.includeArchived, options.includeDeleted],
    [],
  )
}

export function useLogsForDate(logDate: string): HabitLog[] {
  return useLiveQuery(() => listLogsForDate(logDate), [logDate], [])
}

export function useLogsBetween(startDate: string, endDate: string): HabitLog[] {
  return useLiveQuery(() => listLogsBetween(startDate, endDate), [startDate, endDate], [])
}

export function useJournals(): JournalEntry[] {
  return useLiveQuery(() => listJournals(), [], [])
}

export function useProfile(): ProfileSettings | null | undefined {
  return useLiveQuery(() => getProfile(), [], undefined)
}

export function useGates(): GateResult[] {
  return useLiveQuery(() => listGates(), [], [])
}
