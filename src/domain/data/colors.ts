import type { HabitColor } from '../schemas'

/** Exact MVP color classes, kept out of domain logic but typed for the UI. */
export const HABIT_COLOR_MAP = {
  indigo: {
    bg: 'bg-indigo-500/15',
    text: 'text-indigo-600 dark:text-indigo-400',
    border: 'border-indigo-500/30',
  },
  emerald: {
    bg: 'bg-emerald-500/15',
    text: 'text-emerald-600 dark:text-emerald-400',
    border: 'border-emerald-500/30',
  },
  amber: {
    bg: 'bg-amber-500/15',
    text: 'text-amber-600 dark:text-amber-400',
    border: 'border-amber-500/30',
  },
  rose: {
    bg: 'bg-rose-500/15',
    text: 'text-rose-600 dark:text-rose-400',
    border: 'border-rose-500/30',
  },
  purple: {
    bg: 'bg-purple-500/15',
    text: 'text-purple-600 dark:text-purple-400',
    border: 'border-purple-500/30',
  },
  blue: {
    bg: 'bg-blue-500/15',
    text: 'text-blue-600 dark:text-blue-400',
    border: 'border-blue-500/30',
  },
} as const satisfies Record<HabitColor, { bg: string; text: string; border: string }>

export const HABIT_COLOR_OPTIONS = [
  { value: 'indigo', label: 'Indigo', dotClass: 'bg-indigo-500' },
  { value: 'emerald', label: 'Hijau', dotClass: 'bg-emerald-500' },
  { value: 'amber', label: 'Kuning', dotClass: 'bg-amber-500' },
  { value: 'rose', label: 'Merah', dotClass: 'bg-rose-500' },
  { value: 'purple', label: 'Ungu', dotClass: 'bg-purple-500' },
  { value: 'blue', label: 'Biru', dotClass: 'bg-blue-500' },
] as const satisfies readonly { value: HabitColor; label: string; dotClass: string }[]

export const HABIT_ICON_OPTIONS = ['🎯', '💪', '💧', '📖', '🌙', '💻', '⚡', '🚫'] as const

export const DEFAULT_HABIT_ICON = HABIT_ICON_OPTIONS[0]
export const DEFAULT_HABIT_COLOR: HabitColor = 'indigo'
export const DEFAULT_REMINDER = '07:00'
