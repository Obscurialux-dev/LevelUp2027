import { useCallback } from 'react'
import { RESET_PACK_HABITS } from '@/domain/data/templates'
import { createHabit, listHabits } from '@/data/repositories'
import { playSound } from '@/lib/audio'
import { triggerHaptic } from '@/lib/haptics'
import { useToast } from '@/components/ui/toast-context'
import { todayKey } from '@/lib/date'
import { id } from '@/locales/id'

/**
 * MVP applyResetPack: adds the six anti-slacker habits. The MVP deduped by
 * lowercase name; the port dedupes by stable templateId (DECISIONS D-12), so
 * pressing twice never creates duplicates and renames stay respected.
 */
export function useApplyResetPack() {
  const { showToast } = useToast()

  return useCallback(async () => {
    const existing = await listHabits()
    const existingTemplateIds = new Set(
      existing.map((habit) => habit.templateId).filter((value): value is string => value !== null),
    )

    let added = 0
    for (const template of RESET_PACK_HABITS) {
      if (existingTemplateIds.has(template.templateId)) continue
      await createHabit({
        name: template.name,
        timeOfDay: template.timeOfDay,
        reminder: template.reminder,
        color: template.color,
        icon: template.icon,
        days: [...template.days],
        target: template.target,
        unit: template.unit,
        createdOn: todayKey(),
        kind: template.kind,
        templateId: template.templateId,
      })
      added += 1
    }

    playSound('levelup')
    triggerHaptic(50)
    showToast(added > 0 ? id.today.resetPackAdded(added) : id.today.resetPackAllExists, 'success')
  }, [showToast])
}
