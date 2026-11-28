import { useCallback } from 'react'
import { createHabit, listHabits, updateHabit } from '@/data/repositories'
import { getMarathonRunHabitInput } from '@/domain/marathon'
import { playSound } from '@/lib/audio'
import { useToast } from '@/components/ui/toast-context'
import { todayKey } from '@/lib/date'
import { id } from '@/locales/id'

/**
 * MVP syncWeekHabitsToTracker, with the DECISIONS D-11 fix: exactly ONE
 * canonical `kind:'marathon_run'` habit is created or updated (name, days,
 * reminder) — it never duplicates and never touches custom habits.
 */
export function useSyncWeekToTracker() {
  const { showToast } = useToast()

  return useCallback(
    async (week: number) => {
      const habits = await listHabits()
      const existing = habits.find((habit) => habit.kind === 'marathon_run')
      const input = getMarathonRunHabitInput(week, todayKey())

      if (existing) {
        await updateHabit(existing.id, {
          name: input.name,
          days: [...input.days],
          reminder: input.reminder,
          timeOfDay: input.timeOfDay,
          target: input.target,
          unit: input.unit,
        })
        showToast(id.coach.syncUpdatedToast(week), 'success')
      } else {
        await createHabit(input)
        showToast(id.coach.syncAddedToast(week), 'success')
      }

      playSound('complete')
    },
    [showToast],
  )
}

interface StrengthHabitInput {
  name: string
  reminder: string
  icon: string
  color: 'indigo' | 'emerald'
  kind: 'strength_a' | 'strength_b'
  days: number[]
}

const STRENGTH_HABITS: readonly StrengthHabitInput[] = [
  {
    name: id.coach.strengthAName,
    reminder: '17:30',
    icon: '💪',
    color: 'indigo',
    kind: 'strength_a',
    days: [3], // Rabu 17:30 (AGENTS.md)
  },
  {
    name: id.coach.strengthBName,
    reminder: '17:30',
    icon: '🦵',
    color: 'emerald',
    kind: 'strength_b',
    days: [5], // Jumat 17:30
  },
]

/** MVP addStrengthHabitsQuick: idempotent via the canonical strength kinds. */
export function useAddStrengthHabits() {
  const { showToast } = useToast()

  return useCallback(async () => {
    const habits = await listHabits()
    const kinds = new Set(habits.map((habit) => habit.kind))

    let added = 0
    for (const item of STRENGTH_HABITS) {
      if (kinds.has(item.kind)) continue
      await createHabit({
        name: item.name,
        timeOfDay: 'malam',
        reminder: item.reminder,
        color: item.color,
        icon: item.icon,
        days: item.days,
        target: 1,
        unit: 'sesi',
        createdOn: todayKey(),
        kind: item.kind,
      })
      added += 1
    }

    playSound('complete')
    showToast(added > 0 ? id.coach.strengthAddedToast : id.coach.strengthExistsToast, 'success')
  }, [showToast])
}
