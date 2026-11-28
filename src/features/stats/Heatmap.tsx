import { buildHeatmap } from '@/domain/stats'
import type { HeatmapCell } from '@/domain/stats'
import type { LogIndex } from '@/domain/logs'
import type { StatsHabit } from '@/domain/stats'
import type { DateKey } from '@/lib/date'
import { id } from '@/locales/id'

const ROW_LABELS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'] as const

function cellClass(cell: HeatmapCell): string {
  if (cell.isFuture) return 'bg-transparent border border-slate-200/40 dark:border-slate-800/40'
  if (cell.state === 'no-target') return 'bg-slate-200 dark:bg-slate-800'
  if (cell.state === 'miss') return 'bg-rose-500/25 border border-rose-500/40'
  if (cell.state === 'skipped') return 'bg-sky-500/25'
  if (cell.state === 'in-progress')
    return 'bg-emerald-300/60 ring-2 ring-indigo-400 dark:bg-emerald-900'
  if (cell.state === 'complete') return 'bg-emerald-500'
  if (cell.ratio < 0.5) return 'bg-emerald-300 dark:bg-emerald-900'
  return 'bg-emerald-400 dark:bg-emerald-700'
}

function cellTitle(cell: HeatmapCell): string {
  if (cell.isFuture) return `${cell.dateKey}: ${id.stats.cellFuture}`
  if (cell.state === 'no-target') return `${cell.dateKey}: ${id.stats.cellNoTarget}`
  if (cell.state === 'miss') return `${cell.dateKey}: ${id.stats.cellMiss(0, cell.scheduledCount)}`
  if (cell.state === 'skipped') return `${cell.dateKey}: ${id.stats.cellAllSkipped}`
  if (cell.state === 'in-progress') return `${cell.dateKey}: ${id.stats.cellInProgress}`
  return `${cell.dateKey}: ${id.stats.cellDone(cell.doneCount, cell.scheduledCount)}`
}

/** GitHub-style 13-week heatmap (columns = weeks, rows = Sen–Min). */
export function Heatmap({
  habits,
  logIndex,
  today,
}: {
  habits: readonly StatsHabit[]
  logIndex: LogIndex
  today: DateKey
}) {
  const cells = buildHeatmap(habits, logIndex, today, 13)

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-darkborder dark:bg-darkcard">
      <div>
        <h3 className="text-sm font-bold">{id.stats.heatmapTitle}</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">{id.stats.heatmapSubtitle}</p>
      </div>

      <div className="flex items-start gap-2 overflow-x-auto pb-1">
        <div
          aria-hidden="true"
          className="grid shrink-0 grid-rows-7 gap-1 pt-0.5 font-mono text-[9px] text-slate-400"
        >
          {ROW_LABELS.map((label) => (
            <span key={label} className="flex h-3.5 items-center">
              {label}
            </span>
          ))}
        </div>
        <div
          className="grid min-w-[260px] flex-1 grid-flow-col grid-rows-7 gap-1"
          role="img"
          aria-label={id.stats.heatmapTitle}
        >
          {cells.map((cell) => (
            <span
              key={cell.dateKey}
              title={cellTitle(cell)}
              className={`size-3.5 rounded-[3px] transition ${cellClass(cell)}`}
            />
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 text-[10px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <div className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="inline-block size-3 rounded-sm border border-rose-500/40 bg-rose-500/25"
          />
          {id.stats.legendMiss}
        </div>
        <div className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="inline-block size-3 rounded-sm bg-slate-200 dark:bg-slate-800"
          />
          {id.stats.legendNoTarget}
        </div>
        <div className="flex items-center gap-1">
          {id.stats.legendPartial}
          <span
            aria-hidden="true"
            className="inline-block size-3 rounded-sm bg-emerald-300 dark:bg-emerald-900"
          />
          <span
            aria-hidden="true"
            className="inline-block size-3 rounded-sm bg-emerald-400 dark:bg-emerald-700"
          />
          <span aria-hidden="true" className="inline-block size-3 rounded-sm bg-emerald-500" />
          {id.stats.legendFull}
        </div>
        <div className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="inline-block size-3 rounded-sm bg-emerald-300/60 ring-2 ring-indigo-400 dark:bg-emerald-900"
          />
          {id.stats.legendInProgress}
        </div>
      </div>
    </div>
  )
}
