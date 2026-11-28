import { buildWeeklyBars } from '@/domain/stats'
import type { LogIndex } from '@/domain/logs'
import type { Habit } from '@/domain/schemas'
import type { DateKey } from '@/lib/date'
import { id } from '@/locales/id'

/** Grafik Batang 7 Hari Terakhir — MVP bar chart with percent labels. */
export function WeeklyBars({
  habits,
  logIndex,
  today,
}: {
  habits: readonly Habit[]
  logIndex: LogIndex
  today: DateKey
}) {
  const bars = buildWeeklyBars(habits, logIndex, today)

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-darkborder dark:bg-darkcard">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold">{id.stats.barTitle}</h3>
        <span className="text-[11px] text-slate-400">{id.stats.barSubtitle}</span>
      </div>
      <div className="grid h-28 grid-cols-7 items-end gap-2 pt-3">
        {bars.map((bar) => (
          <div key={bar.dateKey} className="flex h-full flex-col items-center justify-end gap-1">
            <span className="font-mono text-[9px] text-slate-500">{bar.percent}%</span>
            <div className="flex h-16 w-full max-w-[26px] items-end overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-800">
              <div
                className="w-full rounded-t-md bg-indigo-500 transition-all duration-300"
                style={{ height: `${bar.percent}%` }}
              />
            </div>
            <span
              className={`text-[10px] font-bold ${bar.isToday ? 'text-indigo-500' : 'text-slate-400'}`}
            >
              {bar.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
