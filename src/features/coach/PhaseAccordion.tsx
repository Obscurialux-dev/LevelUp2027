import { getPlanPhases, getWeekDateRange } from '@/domain/marathon'
import { formatWeekRangeId } from '@/lib/date'
import { id } from '@/locales/id'
import { useCoachStore } from './coachStore'

interface PhaseAccordionProps {
  startDate: string
  activeWeek: number
}

const PHASE_TITLES = ['Fondasi', 'Membangun Basis', 'Spesifik Maraton', 'Taper & Race Week']

/**
 * Ringkasan 4 Fase as collapsible groups. Titles/ranges derive from the plan
 * data (DECISIONS D-30); the group containing the active week starts open.
 */
export function PhaseAccordion({ startDate, activeWeek }: PhaseAccordionProps) {
  const selectWeek = useCoachStore((state) => state.selectWeek)
  const phases = getPlanPhases()

  return (
    <div className="space-y-2">
      {phases.map((phase, index) => {
        const title = id.coach.phaseTitle(
          index + 1,
          PHASE_TITLES[index] ?? phase.phase,
          phase.startWeek,
          phase.endWeek,
        )
        const containsActive = activeWeek >= phase.startWeek && activeWeek <= phase.endWeek
        return (
          <details
            key={phase.phase}
            open={containsActive}
            className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-darkborder dark:bg-darkcard"
          >
            <summary className="flex min-h-[36px] cursor-pointer list-none items-center justify-between text-xs font-extrabold">
              <span>{title}</span>
              <span className="text-slate-400" aria-hidden="true">
                ▼
              </span>
            </summary>
            <div className="mt-2 space-y-1.5 border-t border-slate-100 pt-2.5 dark:border-slate-800">
              {phase.weeks.map((week) => {
                const { start, end } = getWeekDateRange(startDate, week.week)
                return (
                  <button
                    key={week.week}
                    type="button"
                    onClick={() => selectWeek(week.week)}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl border p-2.5 text-left transition ${
                      week.week === activeWeek
                        ? 'border-indigo-500/40 bg-indigo-500/10 font-bold'
                        : 'border-transparent bg-slate-50 hover:border-slate-300 dark:bg-slate-900/50 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold">
                        Minggu {week.week}{' '}
                        <span className="font-normal text-slate-400">
                          ({formatWeekRangeId(start, end)})
                        </span>
                      </p>
                      <p className="truncate text-[11px] text-slate-500">
                        {week.sessions[week.sessions.length - 1]?.label}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] font-bold text-indigo-500">
                      {week.totalKm}
                    </span>
                  </button>
                )
              })}
            </div>
          </details>
        )
      })}
    </div>
  )
}
