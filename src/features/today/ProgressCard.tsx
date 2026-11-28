import type { DateKey } from '@/lib/date'
import { getHabitLog } from '@/domain/logs'
import type { LogIndex } from '@/domain/logs'
import { calculateHabitStreak } from '@/domain/streak'
import { isScheduledOn } from '@/domain/scheduling'
import type { Habit } from '@/domain/schemas'
import { ProgressRing } from '@/components/ui/ProgressRing'
import { id } from '@/locales/id'

interface ProgressCardProps {
  habits: Habit[]
  logIndex: LogIndex
  dateKey: DateKey
  today: DateKey
}

function subtitleFor(hasHabits: boolean, total: number, percent: number): string {
  if (!hasHabits) return id.today.subtitleNoHabits
  if (total === 0) return id.today.subtitleNoSchedule
  if (percent === 100) return id.today.subtitlePerfect
  if (percent >= 50) return id.today.subtitleHalf
  return id.today.subtitleStart
}

function formatDateLabel(dateKey: DateKey, today: DateKey): string {
  const date = new Date(dateKey) // local midnight of the key — display only
  const formatted = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  }).format(date)
  return dateKey === today ? `${id.today.todayLabel} • ${formatted}` : formatted
}

/** Ringkasan Progres Harian — the MVP progress ring card. */
export function ProgressCard({ habits, logIndex, dateKey, today }: ProgressCardProps) {
  const scheduled = habits.filter((habit) => isScheduledOn(habit, dateKey))
  const completed = scheduled.filter(
    (habit) => getHabitLog(logIndex, dateKey, habit.id, habit.target).status === 'done',
  ).length
  const skipped = scheduled.filter(
    (habit) => getHabitLog(logIndex, dateKey, habit.id, habit.target).status === 'skipped',
  ).length

  const total = scheduled.length
  const effectiveTotal = Math.max(1, total - skipped)
  const percent = total === 0 ? 0 : Math.min(100, Math.round((completed / effectiveTotal) * 100))

  // MVP chip: the best current streak across habits, walked back from today.
  const bestStreak = habits.reduce(
    (max, habit) => Math.max(max, calculateHabitStreak(habit, logIndex, today)),
    0,
  )

  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-darkborder dark:bg-darkcard">
      <div className="min-w-0 space-y-1">
        <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
          {formatDateLabel(dateKey, today)}
        </span>
        <h2 className="text-base font-bold">{id.today.progressOf(completed, total)}</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {subtitleFor(habits.length > 0, total, percent)}
        </p>
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="inline-flex items-center gap-1 rounded-lg bg-orange-500/10 px-2.5 py-1 text-xs font-semibold text-orange-600 dark:text-orange-400">
            {id.today.bestStreak(bestStreak)}
          </span>
        </div>
      </div>

      <ProgressRing percent={percent} />
    </div>
  )
}
