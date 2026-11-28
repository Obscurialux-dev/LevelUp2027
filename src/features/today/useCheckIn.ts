import { useCallback } from 'react'
import { getHabitLog, normalizeTarget } from '@/domain/logs'
import type { LogIndex } from '@/domain/logs'
import type { Habit } from '@/domain/schemas'
import { clearLog, setLog } from '@/data/repositories'
import { playSound } from '@/lib/audio'
import { triggerHaptic } from '@/lib/haptics'
import { useToast } from '@/components/ui/toast-context'
import { id } from '@/locales/id'

export type MenuAction = 'done' | 'skipped' | 'missed' | 'reset'

interface CheckInArgs {
  habits: Habit[]
  logIndex: LogIndex
  dateKey: string
}

/** Returns the MVP's per-habit actions, wired to repositories + cues. */
export function useCheckIn({ habits, logIndex, dateKey }: CheckInArgs) {
  const { showToast } = useToast()

  const findHabit = useCallback(
    (habitId: string) => habits.find((habit) => habit.id === habitId),
    [habits],
  )

  /** MVP handleCardPrimaryTap: counters increment, plain habits toggle. */
  const primaryTap = useCallback(
    async (habitId: string) => {
      const habit = findHabit(habitId)
      if (!habit) return

      const log = getHabitLog(logIndex, dateKey, habit.id, habit.target)
      const target = normalizeTarget(habit.target)

      if (target > 1) {
        if (log.status === 'done') {
          await clearLog(habit.id, dateKey)
          playSound('undo')
          showToast(id.toast.counterReset(habit.name))
        } else {
          const nextCount = log.count + 1
          if (nextCount >= target) {
            await setLog({ habitId: habit.id, logDate: dateKey, status: 'done', count: target })
            playSound('complete')
            triggerHaptic(40)
            showToast(id.toast.targetReached(habit.name, target), 'success')
          } else {
            await setLog({
              habitId: habit.id,
              logDate: dateKey,
              status: 'none',
              count: nextCount,
            })
            playSound('tap')
            triggerHaptic(20)
            showToast(id.toast.increment(nextCount, target, habit.unit))
          }
        }
      } else if (log.status === 'done') {
        await clearLog(habit.id, dateKey)
        playSound('undo')
        showToast(id.toast.undone(habit.name))
      } else {
        await setLog({ habitId: habit.id, logDate: dateKey, status: 'done', count: 1 })
        playSound('complete')
        triggerHaptic(35)
        showToast(id.toast.checkInDone(habit.name), 'success')
      }
    },
    [findHabit, logIndex, dateKey, showToast],
  )

  /** MVP setHabitExplicitStatus (plus an explicit reset row). */
  const setExplicitStatus = useCallback(
    async (habitId: string, action: MenuAction) => {
      const habit = findHabit(habitId)
      if (!habit) return
      const target = normalizeTarget(habit.target)

      if (action === 'done') {
        await setLog({ habitId: habit.id, logDate: dateKey, status: 'done', count: target })
        playSound('complete')
        triggerHaptic(35)
        showToast(id.toast.markedDone, 'success')
      } else if (action === 'skipped') {
        await setLog({ habitId: habit.id, logDate: dateKey, status: 'skipped', count: 0 })
        playSound('skip')
        triggerHaptic(20)
        showToast(id.toast.markedSkipped)
      } else if (action === 'missed') {
        await setLog({ habitId: habit.id, logDate: dateKey, status: 'missed', count: 0 })
        playSound('undo')
        showToast(id.toast.markedMissed, 'warn')
      } else {
        await clearLog(habit.id, dateKey)
        playSound('undo')
        showToast(id.toast.resetToNone)
      }
    },
    [findHabit, dateKey, showToast],
  )

  return { primaryTap, setExplicitStatus }
}
