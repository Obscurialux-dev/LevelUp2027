import { GRADUATION_GATES } from '@/domain/marathon'
import type { GateId, GateResult, GateStatus } from '@/domain/schemas'
import { setGateStatus as persistGateStatus } from '@/data/repositories'
import { playSound } from '@/lib/audio'
import { useToast } from '@/components/ui/toast-context'
import { id } from '@/locales/id'

interface GatesListProps {
  gates: GateResult[]
}

const STATUS_BADGE: Partial<Record<GateStatus, string>> = {
  passed: id.coach.gatePassed,
  repeat: id.coach.gateRepeat,
  downgrade: id.coach.gateDowngrade,
}

const GATE_TOAST: Record<GateStatus, { message: string; type: 'success' | 'info' }> = {
  passed: { message: id.coach.gateToastPassed, type: 'success' },
  repeat: { message: id.coach.gateToastRepeat, type: 'info' },
  downgrade: { message: id.coach.gateToastDowngrade, type: 'info' },
}

/** 🚦 3 Gerbang Kelulusan — tap a status to set it, tap again to clear (MVP). */
export function GatesList({ gates }: GatesListProps) {
  const { showToast } = useToast()

  const choose = async (gateId: GateId, status: GateStatus) => {
    const existing = gates.find((gate) => gate.gateId === gateId)
    const next = existing?.status === status ? null : status
    await persistGateStatus(gateId, next)
    playSound(status === 'passed' ? 'complete' : 'skip')
    if (next) {
      showToast(GATE_TOAST[status].message, GATE_TOAST[status].type)
    }
  }

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-darkborder dark:bg-darkcard">
      <div>
        <h4 className="text-xs font-extrabold tracking-wider text-indigo-600 uppercase dark:text-indigo-400">
          {id.coach.gatesTitle}
        </h4>
        <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
          {id.coach.gatesSubtitle}
        </p>
      </div>

      <div className="space-y-2.5">
        {GRADUATION_GATES.map((gate) => {
          const status = gates.find((result) => result.gateId === gate.id)?.status
          return (
            <div
              key={gate.id}
              className={`space-y-2 rounded-xl border p-3 transition ${
                status === 'passed'
                  ? 'border-emerald-500/35 bg-emerald-500/10'
                  : status === 'downgrade'
                    ? 'border-amber-500/35 bg-amber-500/10'
                    : 'border-slate-200/80 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-extrabold">{gate.title}</p>
                {status && (
                  <span
                    className={`text-[10px] font-bold ${
                      status === 'passed'
                        ? 'text-emerald-500'
                        : status === 'repeat'
                          ? 'text-sky-500'
                          : 'text-amber-500'
                    }`}
                  >
                    {STATUS_BADGE[status]}
                  </span>
                )}
              </div>
              <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                {id.common.requirementPrefix} {gate.requirement}
              </p>
              <p className="text-[10px] text-slate-500">{gate.fallback}</p>
              <div className="grid grid-cols-3 gap-1.5 pt-1">
                {(
                  [
                    ['passed', id.coach.gateBtnPassed],
                    ['repeat', id.coach.gateBtnRepeat],
                    ['downgrade', id.coach.gateBtnDowngrade],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={status === value}
                    onClick={() => void choose(gate.id, value)}
                    className={`min-h-[38px] rounded-lg text-[11px] font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 ${
                      status === value
                        ? value === 'passed'
                          ? 'bg-emerald-600 text-white'
                          : value === 'repeat'
                            ? 'bg-sky-600 text-white'
                            : 'bg-amber-600 text-white'
                        : value === 'passed'
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : value === 'repeat'
                            ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                            : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
