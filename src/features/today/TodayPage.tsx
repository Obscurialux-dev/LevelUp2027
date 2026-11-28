import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { habitLogsToIndex } from '@/domain/logs'
import type { LogIndex } from '@/domain/logs'
import { isScheduledOn } from '@/domain/scheduling'
import type { Habit } from '@/domain/schemas'
import { useHabits, useLogsForDate } from '@/data/hooks'
import { id } from '@/locales/id'
// The sheet pulls vaul + react-hook-form + zod; load it only when opened.
const HabitSheet = lazy(() =>
  import('@/features/habits/HabitSheet').then((m) => ({ default: m.HabitSheet })),
)
import { ProgressCard } from './ProgressCard'
import { HabitList } from './HabitList'
import { TodayEmptyState, TodayFab } from './TodayEmptyState'
import { useDateStore } from './dateStore'
import { useTodayKey } from './useTodayKey'

/**
 * TAB 1: HARI INI — progress card, grouped habit list, empty/rest states.
 * Reads and writes only through repositories/hooks; the selected date comes
 * from the shared date store (the header calendar drives it too).
 */
export function TodayPage() {
  const today = useTodayKey()
  const selectedDate = useDateStore((state) => state.selectedDate)
  const dateKey = selectedDate ?? today

  const habits = useHabits()
  const logs = useLogsForDate(dateKey)

  const [sheetOpen, setSheetOpen] = useState(false)
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null)

  const logIndex: LogIndex = useMemo(() => habitLogsToIndex(logs), [logs])
  const habitsToday = useMemo(
    () => habits.filter((habit) => isScheduledOn(habit, dateKey)),
    [habits, dateKey],
  )

  const openCreate = () => {
    setEditingHabit(null)
    setSheetOpen(true)
  }
  const openEdit = (habit: Habit) => {
    setEditingHabit(habit)
    setSheetOpen(true)
  }
  const closeSheet = () => {
    setSheetOpen(false)
    setEditingHabit(null)
  }

  // Manifest shortcut "Tambah kebiasaan" lands on /today?add=1.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('add') === '1') {
      openCreate()
      params.delete('add')
      const query = params.toString()
      window.history.replaceState(
        null,
        '',
        `${window.location.pathname}${query ? `?${query}` : ''}`,
      )
    }
  }, [])

  return (
    <section className="space-y-4">
      <ProgressCard habits={habits} logIndex={logIndex} dateKey={dateKey} today={today} />

      {habits.length === 0 ? (
        <TodayEmptyState onCreate={openCreate} />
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
        <HabitList
          habitsToday={habitsToday}
          logIndex={logIndex}
          dateKey={dateKey}
          onEdit={openEdit}
        />
      )}

      <TodayFab onClick={openCreate} />
      {sheetOpen && (
        <Suspense fallback={null}>
          <HabitSheet open={sheetOpen} editing={editingHabit} onClose={closeSheet} />
        </Suspense>
      )}
    </section>
  )
}
