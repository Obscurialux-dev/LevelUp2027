import { calculateHabitStats } from '@/domain/stats'
import { calculateHabitStreak } from '@/domain/streak'
import type { LogIndex } from '@/domain/logs'
import type { Habit } from '@/domain/schemas'
import type { DateKey } from '@/lib/date'
import { id } from '@/locales/id'

interface HabitBreakdownProps {
  habits: readonly Habit[]
  logIndex: LogIndex
  today: DateKey
  onEdit: (habit: Habit) => void
}

/** Rincian Per Kebiasaan (30 hari + streak) with the MVP row layout. */
export function HabitBreakdown({ habits, logIndex, today, onEdit }: HabitBreakdownProps) {
  if (habits.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-darkborder dark:bg-darkcard">
        <h3 className="mb-2 text-sm font-bold">{id.stats.breakdownTitle}</h3>
        <p className="py-3 text-center text-xs text-slate-500">{id.stats.breakdownEmpty}</p>
      </div>
    )
  }

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-darkborder dark:bg-darkcard">
      <h3 className="text-sm font-bold">{id.stats.breakdownTitle}</h3>
      {habits.map((habit) => {
        const stats = calculateHabitStats(habit, logIndex, today, 30)
        const streak = calculateHabitStreak(habit, logIndex, today)
        return (
          <div
            key={habit.id}
            className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/70 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/60"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="shrink-0 text-lg" aria-hidden="true">
                {habit.icon || '🎯'}
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold">{habit.name}</p>
                <p className="text-[10px] text-slate-500">
                  {id.stats.breakdown30(stats.rate, stats.done, stats.total)}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span className="font-mono text-xs font-extrabold text-orange-500">🔥 {streak}d</span>
              <button
                type="button"
                onClick={() => onEdit(habit)}
                aria-label={`${id.stats.editAria}: ${habit.name}`}
                className="min-h-[36px] min-w-[36px] rounded-lg bg-slate-200/70 text-xs font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:bg-slate-800"
              >
                ✏️
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}
