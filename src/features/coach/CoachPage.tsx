import { useState } from 'react'
import {
  getPlanWeek,
  getRaceDateLabel,
  getMarathonProgress,
  getWeekDateLabel,
} from '@/domain/marathon'
import { MARATHON_PLAN_24W } from '@/domain/data/marathonPlan'
import { updateProfile } from '@/data/repositories'
import { useGates, useProfile } from '@/data/hooks'
import { useToast } from '@/components/ui/toast-context'
import { DEFAULT_MARATHON_START_DATE } from '@/domain/marathon'
import { useTodayKey } from '@/features/today/useTodayKey'
import { id } from '@/locales/id'
import { useCoachStore } from './coachStore'
import { WeekDetailCard } from './WeekDetailCard'
import { GatesList } from './GatesList'
import { PhaseAccordion } from './PhaseAccordion'
import { StrengthTab } from './StrengthTab'
import { GuideTab } from './GuideTab'

type CoachTab = 'plan' | 'strength' | 'guide'

const TABS: readonly { key: CoachTab; label: string }[] = [
  { key: 'plan', label: id.coach.tabPlan },
  { key: 'strength', label: id.coach.tabStrength },
  { key: 'guide', label: id.coach.tabGuide },
]

const TAB_CLASS = {
  active:
    'min-h-[44px] rounded-xl px-2 py-2 text-[11px] font-extrabold bg-indigo-600 text-white shadow-sm transition',
  idle: 'min-h-[44px] rounded-xl px-2 py-2 text-[11px] font-bold text-slate-600 transition dark:text-slate-400',
}

export function CoachPage() {
  const today = useTodayKey()
  const profile = useProfile()
  const gates = useGates()
  const { showToast } = useToast()
  const selectedCoachWeek = useCoachStore((state) => state.selectedCoachWeek)
  const selectWeek = useCoachStore((state) => state.selectWeek)
  const [tab, setTab] = useState<CoachTab>('plan')

  const startDate = profile?.marathonStartDate ?? DEFAULT_MARATHON_START_DATE
  const computedWeek = getMarathonProgress(today, startDate).week
  const activeWeek = selectedCoachWeek ?? computedWeek
  const plan = getPlanWeek(activeWeek)

  const onStartDateChange = async (value: string) => {
    if (!value) return
    await updateProfile({ marathonStartDate: value })
    selectWeek(getMarathonProgress(today, value).week)
    showToast(id.coach.startSetToast(value))
  }

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-extrabold">{id.coach.title}</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">{id.coach.subtitle}</p>
      </div>

      <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-slate-200 bg-slate-200/70 p-1 dark:border-darkborder dark:bg-darkcard">
        {TABS.map((entry) => (
          <button
            key={entry.key}
            type="button"
            aria-pressed={tab === entry.key}
            onClick={() => setTab(entry.key)}
            className={TAB_CLASS[tab === entry.key ? 'active' : 'idle']}
          >
            {entry.label}
          </button>
        ))}
      </div>

      {tab === 'plan' && (
        <div className="space-y-4">
          <div className="space-y-3 rounded-2xl border border-indigo-500/30 bg-linear-to-br from-slate-900 to-indigo-950 p-4 text-white">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded bg-amber-400 px-2 py-0.5 text-[10px] font-bold tracking-wider text-slate-950 uppercase">
                {plan.phase}
              </span>
              <span className="font-mono text-[11px] text-indigo-300">
                {id.coach.raceLabel(getRaceDateLabel(startDate))}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-base font-extrabold">
                  {id.coach.weekTitle(plan.week, plan.week === computedWeek)}
                </h3>
                <p className="mt-0.5 truncate text-xs text-slate-300">
                  {id.coach.weekSummary(plan.totalKm, getWeekDateLabel(startDate, plan.week))}
                </p>
              </div>
              <select
                value={activeWeek}
                onChange={(event) => selectWeek(Number(event.target.value))}
                aria-label={id.coach.weekJumpAria}
                className="min-h-[44px] rounded-xl border border-white/20 bg-white/10 px-2.5 py-1.5 font-mono text-xs font-bold text-white"
              >
                {MARATHON_PLAN_24W.map((week) => (
                  <option key={week.week} value={week.week} className="text-slate-900">
                    {id.coach.weekOption(week.week, week.totalKm)}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-2">
              <label htmlFor="coach-start-date" className="text-[11px] text-slate-300">
                {id.coach.startLabel}
              </label>
              <input
                id="coach-start-date"
                type="date"
                value={startDate}
                onChange={(event) => void onStartDateChange(event.target.value)}
                className="min-h-[38px] rounded-xl border border-white/20 bg-white/10 px-2.5 py-1 font-mono text-xs text-white"
              />
            </div>
          </div>

          <WeekDetailCard plan={plan} />
          <GatesList gates={gates} />
          <PhaseAccordion startDate={startDate} activeWeek={activeWeek} />
        </div>
      )}

      {tab === 'strength' && <StrengthTab />}
      {tab === 'guide' && <GuideTab />}
    </section>
  )
}
