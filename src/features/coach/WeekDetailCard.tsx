import type { MarathonWeek } from '@/domain/marathon'
import { id } from '@/locales/id'
import { useSyncWeekToTracker } from './useCoachActions'

interface WeekDetailCardProps {
  plan: MarathonWeek
}

/** Detail sesi minggu terpilih + tombol sinkron ke tracker (MVP card). */
export function WeekDetailCard({ plan }: WeekDetailCardProps) {
  const syncWeek = useSyncWeekToTracker()

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-darkborder dark:bg-darkcard">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-xs font-extrabold tracking-wider text-indigo-600 uppercase dark:text-indigo-400">
          {id.coach.sessionsTitle(plan.week)}
        </h4>
        <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] text-slate-500 dark:bg-slate-800">
          {id.coach.mondayRest}
        </span>
      </div>

      <p className="rounded-xl border border-slate-200/60 bg-slate-50 p-2.5 text-[11px] text-slate-500 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400">
        💡 {plan.note}
      </p>

      <div className="space-y-1.5">
        {plan.sessions.map((session) => (
          <div
            key={`${session.day}-${session.label}`}
            className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/70 bg-slate-50 p-2.5 text-xs dark:border-slate-800 dark:bg-slate-900/50"
          >
            <span className="w-16 shrink-0 font-bold text-slate-500 dark:text-slate-400">
              {session.day}
            </span>
            <span
              className={`flex-1 font-semibold ${
                session.day === 'Minggu' ? 'font-bold text-indigo-600 dark:text-indigo-300' : ''
              }`}
            >
              {session.label}
            </span>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => void syncWeek(plan.week)}
        className="min-h-[44px] w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-500/20 transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
      >
        {id.coach.syncButton(plan.week)}
      </button>
    </div>
  )
}
