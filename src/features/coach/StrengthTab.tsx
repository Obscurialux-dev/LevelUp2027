import { STRENGTH_A_EXERCISES, STRENGTH_B_EXERCISES } from '@/domain/data/strength'
import { id } from '@/locales/id'
import { useAddStrengthHabits } from './useCoachActions'
import { useWorkoutTimer } from './useWorkoutTimer'

function ExerciseList({
  title,
  exercises,
}: {
  title: string
  exercises: readonly { name: string; reps: string; desc: string }[]
}) {
  return (
    <div className="space-y-2">
      <h4 className="text-xs font-extrabold tracking-wider text-slate-500 uppercase">{title}</h4>
      {exercises.map((exercise) => (
        <div
          key={exercise.name}
          className="rounded-xl border border-slate-200/70 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-slate-900/60"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold">{exercise.name}</p>
            <span className="shrink-0 font-mono text-[10px] font-bold text-indigo-500">
              {exercise.reps}
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{exercise.desc}</p>
        </div>
      ))}
    </div>
  )
}

/** SUB-TAB 2: Strength A/B + the wall-clock workout timer (DECISIONS D-29). */
export function StrengthTab() {
  const addStrength = useAddStrengthHabits()
  const timer = useWorkoutTimer(45)

  return (
    <div className="space-y-4">
      <div className="space-y-2 rounded-2xl border border-emerald-500/30 bg-linear-to-br from-emerald-900 to-teal-950 p-4 text-white">
        <span className="rounded bg-emerald-400 px-2 py-0.5 text-[10px] font-bold tracking-wider text-slate-950 uppercase">
          {id.coach.strengthBadge}
        </span>
        <h3 className="text-sm font-extrabold">{id.coach.strengthTitle}</h3>
        <p className="text-xs leading-relaxed text-emerald-100">
          {id.coach.strengthIntro} <b>{id.coach.strengthIntroBold}</b>
        </p>
      </div>

      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-darkborder dark:bg-darkcard">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-extrabold">{id.coach.timerTitle}</h4>
            <p className="text-[11px] text-slate-500">{id.coach.timerSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => void addStrength()}
            className="min-h-[44px] shrink-0 rounded-xl bg-indigo-500/10 px-3 py-2 text-[11px] font-bold text-indigo-600 transition hover:bg-indigo-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:text-indigo-400"
          >
            {id.coach.addStrengthButton}
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-100 p-3 dark:bg-slate-900">
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-indigo-600 dark:text-indigo-400">
              {id.coach.timerIdleLabel}
            </p>
            <p role="timer" aria-live="off" className="mt-0.5 font-mono text-2xl font-extrabold">
              {timer.display}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={timer.toggle}
              className={`min-h-[44px] rounded-xl px-4 py-2 text-xs font-bold text-white shadow-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 ${
                timer.running
                  ? 'bg-amber-600 hover:bg-amber-700'
                  : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              {timer.running
                ? id.coach.timerPause
                : timer.state === 'paused'
                  ? id.coach.timerResume
                  : id.coach.timerStart}
            </button>
            <button
              type="button"
              onClick={timer.reset}
              aria-label={id.coach.timerResetAria}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-slate-200 text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:bg-slate-800 dark:text-slate-300"
            >
              ↺
            </button>
          </div>
        </div>
      </div>

      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-darkborder dark:bg-darkcard">
        <ExerciseList title="Strength A — Rabu" exercises={STRENGTH_A_EXERCISES} />
        <ExerciseList title="Strength B — Jumat" exercises={STRENGTH_B_EXERCISES} />
      </div>
    </div>
  )
}
