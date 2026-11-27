import { useMemo } from 'react'
import { habitLogsToIndex } from '@/domain/logs'
import type { LogIndex } from '@/domain/logs'
import { isScheduledOn } from '@/domain/scheduling'
import { useHabits, useLogsForDate } from '@/data/hooks'
import { id } from '@/locales/id'
import { ProgressCard } from './ProgressCard'
import { HabitList } from './HabitList'
import { TodayEmptyState, TodayFab } from './TodayEmptyState'
import { useDateStore } from './dateStore'
import { useTodayKey } from './useTodayKey'

/**
 * TAB 1: HARI INI — progress card, grouped habit list, empty/rest states.
 * Reads and writes only through repositories/hooks; the selected date comes
 * from the shared date store (the header calendar drives it too). The habit
 * add/edit sheet (next commit) hangs off TodayFab / the card Edit action.
 */
export function TodayPage() {
  const today = useTodayKey()
  const selectedDate = useDateStore((state) => state.selectedDate)
  const dateKey = selectedDate ?? today

  const habits = useHabits()
  const logs = useLogsForDate(dateKey)

  const logIndex: LogIndex = useMemo(() => habitLogsToIndex(logs), [logs])
  const habitsToday = useMemo(
    () => habits.filter((habit) => isScheduledOn(habit, dateKey)),
    [habits, dateKey],
  )

  // The vaul habit sheet (next commit) mounts here when open.
  return (
    <section className="space-y-4">
      <ProgressCard habits={habits} logIndex={logIndex} dateKey={dateKey} today={today} />

      {habits.length === 0 ? (
        <TodayEmptyState onCreate={() => {}} />
      ) : habitsToday.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-4 py-8 text-center dark:border-darkborder dark:bg-darkcard">
          <p className="mb-2 text-2xl" aria-hidden="true">
            🌴
          </p>
          <p className="text-xs font-bold">{id.today.restDayTitle}</p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            {id.today.restDayBody}
          </p>
        </div>
      ) : (
        <HabitList habitsToday={habitsToday} logIndex={logIndex} dateKey={dateKey} />
      )}

      <TodayFab onClick={() => {}} />
    </section>
  )
}
