import type { HabitColor, HabitKind, HabitTimeOfDay } from '../schemas'

export const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6] as const
export const WEEKDAYS_ONLY = [1, 2, 3, 4, 5] as const

export interface HabitTemplate {
  templateId: string
  name: string
  timeOfDay: HabitTimeOfDay
  reminder: string
  color: HabitColor
  icon: string
  days: readonly number[]
  target: number
  unit: string
  kind: HabitKind
}

/**
 * The six instant templates from the MVP habit sheet. Names, reminders, colors,
 * icons, targets, units and weekdays are copied verbatim.
 */
export const QUICK_HABIT_TEMPLATES = [
  {
    templateId: 'water',
    name: 'Minum air putih',
    timeOfDay: 'pagi',
    reminder: '08:00',
    color: 'blue',
    icon: '💧',
    days: ALL_DAYS,
    target: 8,
    unit: 'gelas',
    kind: 'custom',
  },
  {
    templateId: 'reading',
    name: 'Baca 5 halaman',
    timeOfDay: 'malam',
    reminder: '21:00',
    color: 'amber',
    icon: '📖',
    days: ALL_DAYS,
    target: 5,
    unit: 'halaman',
    kind: 'custom',
  },
  {
    templateId: 'skill',
    name: 'Upgrade Skill / Coding 30 Menit',
    timeOfDay: 'malam',
    reminder: '20:00',
    color: 'indigo',
    icon: '💻',
    days: ALL_DAYS,
    target: 1,
    unit: 'sesi',
    kind: 'custom',
  },
  {
    templateId: 'sleep',
    name: 'Tidur Sebelum Jam 23:30',
    timeOfDay: 'malam',
    reminder: '23:00',
    color: 'purple',
    icon: '🌙',
    days: ALL_DAYS,
    target: 1,
    unit: 'kali',
    kind: 'custom',
  },
  {
    templateId: 'no-sugar',
    name: 'No Minuman Manis / Gula',
    timeOfDay: 'siang',
    reminder: '12:30',
    color: 'rose',
    icon: '🚫',
    days: ALL_DAYS,
    target: 1,
    unit: 'hari',
    kind: 'custom',
  },
  {
    templateId: 'exercise',
    name: 'Olahraga 15 Menit',
    timeOfDay: 'pagi',
    reminder: '07:00',
    color: 'emerald',
    icon: '💪',
    days: ALL_DAYS,
    target: 1,
    unit: 'sesi',
    kind: 'custom',
  },
] as const satisfies readonly HabitTemplate[]

/**
 * Reset Pack 2027 (MVP `applyResetPack`). A stable `templateId` replaces
 * name-only deduplication (DECISIONS D-12).
 */
export const RESET_PACK_HABITS = [
  {
    templateId: 'reset-wake',
    name: 'Bangun sebelum 07:00',
    timeOfDay: 'pagi',
    reminder: '06:45',
    color: 'amber',
    icon: '⏰',
    days: ALL_DAYS,
    target: 1,
    unit: '',
    kind: 'custom',
  },
  {
    templateId: 'reset-exercise',
    name: 'Olahraga 15 menit',
    timeOfDay: 'pagi',
    reminder: '07:15',
    color: 'emerald',
    icon: '💪',
    days: ALL_DAYS,
    target: 1,
    unit: 'sesi',
    kind: 'custom',
  },
  {
    templateId: 'reset-no-sugar',
    name: 'Tanpa minuman manis',
    timeOfDay: 'siang',
    reminder: '12:30',
    color: 'blue',
    icon: '🚫',
    days: ALL_DAYS,
    target: 1,
    unit: '',
    kind: 'custom',
  },
  {
    templateId: 'reset-reply',
    name: 'Balas chat penting (zero overthink)',
    timeOfDay: 'siang',
    reminder: '14:00',
    color: 'indigo',
    icon: '⚡',
    days: WEEKDAYS_ONLY,
    target: 1,
    unit: '',
    kind: 'custom',
  },
  {
    templateId: 'reset-task',
    name: 'Kerjakan 1 tugas tertunda',
    timeOfDay: 'malam',
    reminder: '19:30',
    color: 'rose',
    icon: '🎯',
    days: ALL_DAYS,
    target: 1,
    unit: 'tugas',
    kind: 'custom',
  },
  {
    templateId: 'reset-sleep',
    name: 'Tidur sebelum tengah malam (target 23:30)',
    timeOfDay: 'malam',
    reminder: '23:00',
    color: 'purple',
    icon: '🌙',
    days: ALL_DAYS,
    target: 1,
    unit: '',
    kind: 'custom',
  },
] as const satisfies readonly HabitTemplate[]

/** Strength routines from `addStrengthHabitsQuick`; both use 17:30 and Malam. */
export const STRENGTH_HABIT_TEMPLATES = [
  {
    templateId: 'strength-a',
    name: 'Strength A Pelari (Rabu • 25 mnt)',
    timeOfDay: 'malam',
    reminder: '17:30',
    color: 'indigo',
    icon: '💪',
    days: [3],
    target: 1,
    unit: 'sesi',
    kind: 'strength_a',
  },
  {
    templateId: 'strength-b',
    name: 'Strength B Ringan Pelari (Jumat • 15 mnt)',
    timeOfDay: 'malam',
    reminder: '17:30',
    color: 'emerald',
    icon: '🦵',
    days: [5],
    target: 1,
    unit: 'sesi',
    kind: 'strength_b',
  },
] as const satisfies readonly HabitTemplate[]

export function getResetPackTemplate(templateId: string): HabitTemplate | null {
  return RESET_PACK_HABITS.find((template) => template.templateId === templateId) ?? null
}
