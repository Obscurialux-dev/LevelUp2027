import { useMemo } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { addDays, rangeDays, startOfWeek } from '@/lib/date'
import type { DateKey } from '@/lib/date'
import { getHabitLog } from '@/domain/logs'
import type { LogIndex } from '@/domain/logs'
import { habitLogsToIndex } from '@/domain/logs'
import { isScheduledOn } from '@/domain/scheduling'
import { useAllLogs, useHabits } from '@/data/hooks'
import { id } from '@/locales/id'
import { useDateStore } from './dateStore'
import { useTodayKey } from './useTodayKey'

const FOCUS_RING =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500'

function dayButtonClass(dateKey: DateKey, selected: DateKey, today: DateKey): string {
  if (dateKey > today) {
    return `flex-1 min-h-[54px] py-1.5 rounded-xl flex flex-col items-center justify-center opacity-40 cursor-not-allowed bg-slate-100 dark:bg-darkcard/50 text-slate-400 border border-transparent ${FOCUS_RING}`
  }
  if (dateKey === selected) {
    return `flex-1 min-h-[54px] py-1.5 rounded-xl flex flex-col items-center justify-center bg-indigo-600 text-white shadow-md shadow-indigo-500/30 font-bold ring-2 ring-indigo-400/60 ${FOCUS_RING}`
  }
  if (dateKey === today) {
    return `flex-1 min-h-[54px] py-1.5 rounded-xl flex flex-col items-center justify-center bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 ring-2 ring-indigo-500 font-bold ${FOCUS_RING}`
  }
  return `flex-1 min-h-[54px] py-1.5 rounded-xl flex flex-col items-center justify-center bg-white dark:bg-darkcard text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-darkborder hover:border-indigo-400 ${FOCUS_RING}`
}

function dotClassFor(scheduled: number, done: number): string {
  if (scheduled === 0) return 'bg-transparent border border-slate-300/60 dark:border-slate-700'
  if (done === scheduled) return 'bg-emerald-400 border-emerald-400'
  if (done > 0) return 'bg-amber-400 border-amber-400'
  return 'bg-transparent border border-slate-300/60 dark:border-slate-700'
}

/** Monday of the week shown in the strip, shifted by the store's weekOffset. */
function visibleMonday(today: DateKey, weekOffset: number): DateKey {
  return weekOffset === 0 ? startOfWeek(today, 1) : addDays(startOfWeek(today, 1), weekOffset * 7)
}

/**
 * Kalender Mingguan 7 Hari (Sen–Min) with the "Kembali ke hari ini" bar —
 * ported from the MVP header, plus prev/next week navigation (DECISIONS D-21).
 */
export function WeeklyCalendar() {
  const today = useTodayKey()
  const selectedDate = useDateStore((state) => state.selectedDate)
  const weekOffset = useDateStore((state) => state.weekOffset)
  const setSelectedDate = useDateStore((state) => state.setSelectedDate)
  const setWeekOffset = useDateStore((state) => state.setWeekOffset)
  const goToday = useDateStore((state) => state.goToday)

  const habits = useHabits()
  const logs = useAllLogs()

  const selected: DateKey = selectedDate ?? today
  const monday = useMemo(() => visibleMonday(today, weekOffset), [today, weekOffset])
  const days = useMemo(() => rangeDays(monday, addDays(monday, 6)), [monday])

  const logIndex: LogIndex = useMemo(() => habitLogsToIndex(logs), [logs])

  const dayInfo = days.map((dateKey) => {
    const scheduled = habits.filter((habit) => isScheduledOn(habit, dateKey))
    const done = scheduled.filter(
      (habit) => getHabitLog(logIndex, dateKey, habit.id, habit.target).status === 'done',
    ).length
    return { dateKey, scheduled: scheduled.length, done }
  })

  const viewingPast = selected !== today || weekOffset !== 0

  return (
    <>
      <div className="flex items-center justify-between gap-1">
        <button
          type="button"
          onClick={() => setWeekOffset(weekOffset - 1)}
          aria-label={id.calendar.prevWeek}
          className={`flex min-h-11 min-w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-darkcard dark:hover:text-indigo-400 ${FOCUS_RING}`}
        >
          <ChevronLeft aria-hidden="true" className="size-4" />
        </button>

        {dayInfo.map(({ dateKey, scheduled, done }, index) => {
          const dayName = id.calendar.days[index] ?? ''
          const isFuture = dateKey > today
          return (
            <button
              key={dateKey}
              type="button"
              disabled={isFuture}
              aria-label={id.calendar.dayAria(dayName, Number(dateKey.slice(8)), dateKey === today)}
              aria-current={dateKey === today ? 'date' : undefined}
              aria-pressed={dateKey === selected}
              onClick={() => setSelectedDate(dateKey)}
              className={dayButtonClass(dateKey, selected, today)}
            >
              <span className="text-[10px] tracking-wider uppercase opacity-85">{dayName}</span>
              <span className="mt-0.5 font-mono text-xs sm:text-sm">
                {Number(dateKey.slice(8))}
              </span>
              <span
                aria-hidden="true"
                className={`mt-1 size-1.5 rounded-full border ${dotClassFor(scheduled, done)}`}
              />
            </button>
          )
        })}

        <button
          type="button"
          onClick={() => setWeekOffset(weekOffset + 1)}
          disabled={weekOffset >= 0}
          aria-label={id.calendar.nextWeek}
          className={`flex min-h-11 min-w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-indigo-600 disabled:opacity-40 dark:hover:bg-darkcard dark:hover:text-indigo-400 ${FOCUS_RING}`}
        >
          <ChevronRight aria-hidden="true" className="size-4" />
        </button>
      </div>

      {viewingPast && (
        <div className="mt-2 flex items-center justify-between rounded-xl border border-indigo-500/25 bg-indigo-500/10 px-3 py-1.5">
          <span className="text-[11px] font-medium text-indigo-700 dark:text-indigo-300">
            {id.calendar.viewingOtherDate}
          </span>
          <button
            type="button"
            onClick={goToday}
            className="min-h-[32px] rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
          >
            {id.calendar.backToToday}
          </button>
        </div>
      )}
    </>
  )
}
