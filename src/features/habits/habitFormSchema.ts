import { z } from 'zod'
import { HABIT_COLORS, HABIT_TIME_OF_DAY } from '@/domain/schemas'

/** Form-level rules mirroring habitSchema + the MVP sheet validation. */
export const habitFormSchema = z.object({
  name: z.string().trim().min(1, 'Nama kebiasaan wajib diisi').max(80),
  timeOfDay: z.enum(HABIT_TIME_OF_DAY),
  reminder: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Waktu pengingat tidak valid (HH:mm)'),
  days: z.array(z.number().int().min(0).max(6)).min(1, 'Pilih minimal 1 hari pelaksanaan!').max(7),
  target: z.number().int().min(1, 'Target minimal 1').max(100, 'Target maksimal 100'),
  unit: z.string().max(20),
  color: z.enum(HABIT_COLORS),
  icon: z.string().min(1).max(16),
})

export type HabitFormValues = z.infer<typeof habitFormSchema>
