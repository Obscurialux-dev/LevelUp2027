import { calculateHabitStreak } from '@/domain/streak'
import { getHabitLog } from '@/domain/logs'
import type { LogIndex } from '@/domain/logs'
import { HABIT_COLOR_MAP } from '@/domain/data/colors'
import type { Habit } from '@/domain/schemas'
import { todayKey } from '@/lib/date'
import type { DateKey } from '@/lib/date'
import { id } from '@/locales/id'
import { useCheckIn } from './useCheckIn'
import type { MenuAction } from './useCheckIn'

interface HabitCardProps {
  habit: Habit
  logIndex: LogIndex
  dateKey: DateKey
  menuOpen: boolean
  onToggleMenu: (habitId: string) => void
  onEdit?: ((habit: Habit) => void) | undefined
}

export function HabitCard({
  habit,
  logIndex,
  dateKey,
  menuOpen,
  onToggleMenu,
  onEdit,
}: HabitCardProps) {
  const { primaryTap, setExplicitStatus } = useCheckIn({
    habits: [habit],
    logIndex,
    dateKey,
  })

  const log = getHabitLog(logIndex, dateKey, habit.id, habit.target)
  const isDone = log.status === 'done'
  const isSkipped = log.status === 'skipped'
  const isMissed = log.status === 'missed'
  const streak = calculateHabitStreak(habit, logIndex, todayKey())
  const colorTheme = HABIT_COLOR_MAP[habit.color] ?? HABIT_COLOR_MAP.indigo
  const isCounter = habit.target > 1

  const runMenu = (action: MenuAction) => {
    void setExplicitStatus(habit.id, action)
    onToggleMenu(habit.id) // close after acting, like the MVP
  }

  return (
    <div
      className={`rounded-2xl border p-3 transition-all duration-200 ${
        isDone
          ? 'border-emerald-500/35 bg-emerald-500/10'
          : isSkipped
            ? 'border-sky-500/30 bg-sky-500/10 opacity-85'
            : isMissed
              ? 'border-rose-500/30 bg-rose-500/10 opacity-85'
              : `bg-white dark:bg-darkcard ${colorTheme.border} hover:shadow-md`
      }`}
    >
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => void primaryTap(habit.id)}
          className="flex min-h-[48px] min-w-0 flex-1 items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
          aria-label={`${habit.name}: ${id.today.markDone(isDone)}`}
        >
          <span
            aria-hidden="true"
            className={`flex size-11 shrink-0 items-center justify-center rounded-xl text-xl ${colorTheme.bg}`}
          >
            {habit.icon || '🎯'}
          </span>
          <span className="min-w-0 flex-1">
            <span
              className={`block text-sm leading-snug font-bold break-words ${
                isDone ? 'text-slate-500 line-through dark:text-slate-400' : ''
              }`}
            >
              {habit.name}
            </span>
            <span className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="font-mono">⏰ {habit.reminder}</span>
              <span className="font-bold text-orange-500">🔥 {streak}d</span>
              {isCounter && (
                <span className="rounded-md bg-indigo-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-indigo-600 dark:text-indigo-300">
                  {log.count}/{habit.target}
                  {habit.unit ? ` ${habit.unit}` : ''}
                </span>
              )}
              {isSkipped && (
                <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-bold text-sky-600 dark:text-sky-300">
                  ❄️ Skipped
                </span>
              )}
              {isMissed && (
                <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-bold text-rose-600 dark:text-rose-300">
                  ⚠️ Missed
                </span>
              )}
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => onToggleMenu(habit.id)}
          aria-label={id.today.menuAria}
          aria-expanded={menuOpen}
          className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-slate-200 text-base font-bold text-slate-500 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          ⋯
        </button>

        <button
          type="button"
          onClick={() => void primaryTap(habit.id)}
          aria-label={id.today.markDone(isDone)}
          className={`flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border-2 text-sm font-extrabold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 ${
            isDone
              ? 'border-emerald-500 bg-emerald-500 text-white shadow-md shadow-emerald-500/25'
              : 'border-slate-300 text-slate-600 hover:border-indigo-500 dark:border-slate-600 dark:text-slate-300'
          }`}
        >
          {isDone ? '✓' : isCounter ? '+1' : ''}
        </button>
      </div>

      {menuOpen && (
        <div
          className={`mt-3 grid animate-pop gap-1.5 border-t border-slate-200 pt-2.5 dark:border-slate-800 ${
            onEdit ? 'grid-cols-3' : 'grid-cols-4'
          }`}
        >
          {(
            [
              ['done', id.today.menuDone],
              ['skipped', id.today.menuSkip],
              ['missed', id.today.menuMissed],
              ['reset', id.today.menuReset],
            ] as const
          ).map(([action, label]) => (
            <button
              key={action}
              type="button"
              onClick={() => runMenu(action)}
              className={MENU_BUTTON_CLASS[action]}
            >
              {label}
            </button>
          ))}
          {onEdit && (
            <button
              type="button"
              onClick={() => {
                onToggleMenu(habit.id)
                onEdit(habit)
              }}
              className="min-h-[44px] rounded-xl bg-slate-200/70 px-2 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-300/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:bg-slate-800 dark:text-slate-200"
            >
              ✏️ Edit
            </button>
          )}
        </div>
      )}
    </div>
  )
}

const MENU_BUTTON_CLASS: Record<MenuAction, string> = {
  done: 'min-h-[44px] rounded-xl bg-emerald-500/15 px-2 py-1.5 text-[11px] font-bold text-emerald-700 hover:bg-emerald-500/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 dark:text-emerald-300',
  skipped:
    'min-h-[44px] rounded-xl bg-sky-500/15 px-2 py-1.5 text-[11px] font-bold text-sky-700 hover:bg-sky-500/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 dark:text-sky-300',
  missed:
    'min-h-[44px] rounded-xl bg-rose-500/15 px-2 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-500/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500 dark:text-rose-300',
  reset:
    'min-h-[44px] rounded-xl bg-slate-200/70 px-2 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-300/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-500 dark:bg-slate-800 dark:text-slate-200',
}
