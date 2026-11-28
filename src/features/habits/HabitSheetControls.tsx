import { HABIT_COLOR_OPTIONS, HABIT_ICON_OPTIONS } from '@/domain/data/colors'
import type { HabitColor } from '@/domain/schemas'
import { id } from '@/locales/id'

const COLOR_ARIA: Record<HabitColor, string> = {
  indigo: id.habits.colorIndigo,
  emerald: id.habits.colorEmerald,
  amber: id.habits.colorAmber,
  rose: id.habits.colorRose,
  purple: id.habits.colorPurple,
  blue: id.habits.colorBlue,
}

export function ColorPicker({
  value,
  onChange,
}: {
  value: HabitColor
  onChange: (color: HabitColor) => void
}) {
  return (
    <div>
      <p className="mb-1.5 text-[11px] font-bold text-slate-500">{id.habits.labelColor}</p>
      <div className="flex flex-wrap gap-2">
        {HABIT_COLOR_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-label={COLOR_ARIA[option.value]}
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
            className={`min-h-[44px] min-w-[44px] rounded-xl ${option.dotClass} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 ${
              value === option.value
                ? 'ring-2 ring-indigo-500 ring-offset-2 dark:ring-offset-darkcard'
                : ''
            }`}
          />
        ))}
      </div>
    </div>
  )
}

export function IconPicker({
  value,
  onChange,
}: {
  value: string
  onChange: (icon: string) => void
}) {
  return (
    <div>
      <p className="mb-1.5 text-[11px] font-bold text-slate-500">{id.habits.labelIcon}</p>
      <div className="flex flex-wrap gap-2">
        {HABIT_ICON_OPTIONS.map((icon) => (
          <button
            key={icon}
            type="button"
            aria-label={id.common.iconAria(icon)}
            aria-pressed={value === icon}
            onClick={() => onChange(icon)}
            className={`flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border bg-slate-100 text-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:bg-slate-800 ${
              value === icon ? 'border-indigo-500 bg-indigo-500/20' : 'border-transparent'
            }`}
          >
            {icon}
          </button>
        ))}
      </div>
    </div>
  )
}

const DAY_LABELS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'] as const
/** Chip order in the MVP sheet: Sen..Min with Sunday last. */
const DAY_VALUES = [1, 2, 3, 4, 5, 6, 0] as const

export function DayChips({
  value,
  onChange,
}: {
  value: number[]
  onChange: (days: number[]) => void
}) {
  const toggle = (day: number) => {
    if (value.includes(day)) {
      onChange(value.filter((entry) => entry !== day))
    } else {
      onChange([...value, day].sort((a, b) => a - b))
    }
  }

  return (
    <div className="flex gap-1.5 pt-1">
      {DAY_VALUES.map((day, index) => {
        const active = value.includes(day)
        return (
          <button
            key={day}
            type="button"
            aria-pressed={active}
            aria-label={DAY_LABELS[index]}
            onClick={() => toggle(day)}
            className={`min-h-[44px] flex-1 rounded-xl text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 ${
              active
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
            }`}
          >
            {DAY_LABELS[index]}
          </button>
        )
      })}
    </div>
  )
}
