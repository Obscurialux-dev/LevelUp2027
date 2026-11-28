import { useMemo, useState } from 'react'
import { habitLogsToIndex } from '@/domain/logs'
import type { LogIndex } from '@/domain/logs'
import { calculateCompletionRate } from '@/domain/stats'
import { calculateHabitStreak } from '@/domain/streak'
import type { Habit } from '@/domain/schemas'
import { useAllLogs, useHabits } from '@/data/hooks'
import { useXpSummary } from '@/features/gamification/useXpSummary'
import { HabitSheet } from '@/features/habits/HabitSheet'
import { useTodayKey } from '@/features/today/useTodayKey'
import { id } from '@/locales/id'
import { Heatmap } from './Heatmap'
import { WeeklyBars } from './WeeklyBars'
import { HabitBreakdown } from './HabitBreakdown'

/**
 * TAB Statistik: 30-day completion %, best streak, total XP, 7-day bars,
 * the 13-week heatmap and per-habit breakdown — all from the domain functions
 * (today unlogged is in progress, not a miss — DECISIONS D-20).
 */
export function StatsPage() {
  const today = useTodayKey()
  const habits = useHabits()
  const logs = useAllLogs()
  const { xp } = useXpSummary()

  const [editingHabit, setEditingHabit] = useState<Habit | null>(null)

  const logIndex: LogIndex = useMemo(() => habitLogsToIndex(logs), [logs])
  const rate30 = useMemo(
    () => calculateCompletionRate(habits, logIndex, today, 30),
    [habits, logIndex, today],
  )
  const bestStreak = useMemo(
    () =>
      habits.reduce((max, habit) => Math.max(max, calculateHabitStreak(habit, logIndex, today)), 0),
    [habits, logIndex, today],
  )

  const openEdit = (habit: Habit) => setEditingHabit(habit)

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-extrabold">{id.stats.title}</h2>
        <span className="rounded-lg bg-indigo-500/10 px-2.5 py-1 font-mono text-xs font-bold text-indigo-500">
          {id.stats.badge}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-3 text-center dark:border-darkborder dark:bg-darkcard">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {id.stats.rateLabel}
          </p>
          <p className="mt-0.5 font-mono text-lg font-extrabold text-emerald-500">{rate30.rate}%</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-3 text-center dark:border-darkborder dark:bg-darkcard">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {id.stats.bestStreakLabel}
          </p>
          <p className="mt-0.5 font-mono text-lg font-extrabold text-orange-500">{bestStreak}d</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-3 text-center dark:border-darkborder dark:bg-darkcard">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {id.stats.totalXpLabel}
          </p>
          <p className="mt-0.5 font-mono text-lg font-extrabold text-amber-500">{xp.xp}</p>
        </div>
      </div>

      <WeeklyBars habits={habits} logIndex={logIndex} today={today} />
      <Heatmap habits={habits} logIndex={logIndex} today={today} />
      <HabitBreakdown habits={habits} logIndex={logIndex} today={today} onEdit={openEdit} />

      <HabitSheet
        open={editingHabit !== null}
        editing={editingHabit}
        onClose={() => setEditingHabit(null)}
      />
    </section>
  )
}
