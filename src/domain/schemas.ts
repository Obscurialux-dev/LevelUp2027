import { z } from 'zod'
import { isValidDateKey } from '@/lib/date'

/**
 * Canonical records. These schemas are the validation boundary for forms,
 * imports, and (later) Edge Function payloads. Domain modules derive their
 * types from here so validation and logic can never drift apart.
 */

export const HABIT_TIME_OF_DAY = ['pagi', 'siang', 'malam'] as const
export const HABIT_COLORS = ['indigo', 'emerald', 'amber', 'rose', 'purple', 'blue'] as const
export const HABIT_KINDS = ['custom', 'marathon_run', 'strength_a', 'strength_b'] as const
/**
 * `none` exists as a stored status so counter habits can persist partial
 * progress (`{status:'none', count:n}`), exactly like the MVP rows. An absent
 * row still normalizes to `{status:'none', count:0}` (logs.ts).
 */
export const LOG_STATUSES = ['done', 'skipped', 'missed', 'none'] as const
export const GATE_IDS = ['gate1', 'gate2', 'gate3'] as const
export const GATE_STATUSES = ['passed', 'repeat', 'downgrade'] as const

export type HabitTimeOfDay = (typeof HABIT_TIME_OF_DAY)[number]
export type HabitColor = (typeof HABIT_COLORS)[number]
export type HabitKind = (typeof HABIT_KINDS)[number]
export type LogStatus = (typeof LOG_STATUSES)[number]
export type GateId = (typeof GATE_IDS)[number]
export type GateStatus = (typeof GATE_STATUSES)[number]

const dateKeySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected a YYYY-MM-DD date')
  .refine(isValidDateKey, 'Date does not exist in the calendar')

const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Expected HH:mm')
const isoDateTimeSchema = z.iso.datetime()
const idSchema = z.string().min(1).max(128)
const userIdSchema = z.string().min(1).max(128).nullable()

export const habitSchema = z.object({
  id: idSchema,
  name: z.string().trim().min(1).max(80),
  timeOfDay: z.enum(HABIT_TIME_OF_DAY),
  reminder: timeSchema,
  color: z.enum(HABIT_COLORS),
  icon: z.string().min(1).max(16),
  days: z
    .array(z.number().int().min(0).max(6))
    .min(1)
    .max(7)
    .refine((days) => new Set(days).size === days.length, 'Weekdays must be unique'),
  target: z.number().int().min(1).max(100),
  unit: z.string().max(20),
  createdOn: dateKeySchema,
  kind: z.enum(HABIT_KINDS),
  templateId: z.string().min(1).max(64).nullable(),
  archivedAt: isoDateTimeSchema.nullable(),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
  deletedAt: isoDateTimeSchema.nullable(),
  userId: userIdSchema,
})

export const habitLogSchema = z.object({
  id: idSchema,
  habitId: idSchema,
  logDate: dateKeySchema,
  status: z.enum(LOG_STATUSES),
  count: z.number().int().min(0),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
  deletedAt: isoDateTimeSchema.nullable(),
  userId: userIdSchema,
})

export const journalEntrySchema = z.object({
  id: idSchema,
  entryDate: dateKeySchema,
  mood: z.string().min(1).max(16),
  note: z.string().trim().min(1).max(4000),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
  deletedAt: isoDateTimeSchema.nullable(),
  userId: userIdSchema,
})

export const profileSettingsSchema = z.object({
  id: z.literal('profile'),
  nickname: z.string().max(25),
  timezone: z
    .string()
    .min(1)
    .refine((timeZone) => {
      try {
        new Intl.DateTimeFormat('en-US', { timeZone })
        return true
      } catch {
        return false
      }
    }, 'Unknown IANA timezone'),
  theme: z.enum(['dark', 'light']),
  soundEnabled: z.boolean(),
  marathonStartDate: dateKeySchema,
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
  deletedAt: isoDateTimeSchema.nullable(),
  userId: userIdSchema,
})

export const gateResultSchema = z.object({
  id: idSchema,
  gateId: z.enum(GATE_IDS),
  status: z.enum(GATE_STATUSES),
  note: z.string().max(500).nullable(),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
  deletedAt: isoDateTimeSchema.nullable(),
  userId: userIdSchema,
})

export type Habit = z.infer<typeof habitSchema>
export type HabitLog = z.infer<typeof habitLogSchema>
export type JournalEntry = z.infer<typeof journalEntrySchema>
export type ProfileSettings = z.infer<typeof profileSettingsSchema>
export type GateResult = z.infer<typeof gateResultSchema>

/** A habit's schedule subset needed by pure scheduling/streak/XP helpers. */
export interface ScheduledHabit {
  id: string
  days: readonly number[]
  createdOn: string
  archivedAt?: string | null
  deletedAt?: string | null
}

export const BACKUP_APP_ID = 'levelup-2027'
export const BACKUP_VERSION = 1

export const backupFileSchema = z.object({
  app: z.literal(BACKUP_APP_ID),
  version: z.literal(BACKUP_VERSION),
  exportedAt: isoDateTimeSchema,
  data: z.object({
    habits: z.array(habitSchema),
    logs: z.array(habitLogSchema),
    journals: z.array(journalEntrySchema),
    settings: profileSettingsSchema.nullable(),
    gates: z.array(gateResultSchema),
  }),
})

export type BackupFile = z.infer<typeof backupFileSchema>

/** Loose shape accepted from the legacy MVP. Mapping is done by the parser. */
export const legacyStateSchema = z.record(z.string(), z.unknown())
export type LegacyState = z.infer<typeof legacyStateSchema>

export const EXPORT_REPORT_LIMIT = 200
