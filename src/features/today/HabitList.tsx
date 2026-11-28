import { useState } from 'react'
import { getHabitLog } from '@/domain/logs'
import type { LogIndex } from '@/domain/logs'
import type { Habit, HabitTimeOfDay } from '@/domain/schemas'
import type { DateKey } from '@/lib/date'
import { id } from '@/locales/id'
import { HabitCard } from './HabitCard'

const GROUPS: readonly { key: HabitTimeOfDay; label: string }[] = [
  { key: 'pagi', label: id.today.groupPagi },
  { key: 'siang', label: id.today.groupSiang },
  { key: 'malam', label: id.today.groupMalam },
]

interface HabitListProps {
  habitsToday: Habit[]
  logIndex: LogIndex
  dateKey: DateKey
  onEdit?: (habit: Habit) => void
}

/** Daftar kebiasaan dikelompokkan Pagi / Siang / Malam — MVP grouping. */
export function HabitList({ habitsToday, logIndex, dateKey, onEdit }: HabitListProps) {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)

  const toggleMenu = (habitId: string) =>
    setOpenMenuId((current) => (current === habitId ? null : habitId))

  return (
    <div className="space-y-5">
      {GROUPS.map((group) => {
        const groupHabits = habitsToday.filter((habit) => habit.timeOfDay === group.key)
        if (groupHabits.length === 0) return null

        const doneInGroup = groupHabits.filter(
          (habit) => getHabitLog(logIndex, dateKey, habit.id, habit.target).status === 'done',
        ).length

        return (
          <section key={group.key} className="space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-xs font-extrabold tracking-wider text-slate-600 uppercase dark:text-slate-300">
                {group.label}
              </h3>
              <span className="font-mono text-[11px] text-slate-400">
                {doneInGroup}/{groupHabits.length}
              </span>
            </div>
            <div className="space-y-2.5">
              {groupHabits.map((habit) => (
                <HabitCard
                  key={habit.id}
                  habit={habit}
                  logIndex={logIndex}
                  dateKey={dateKey}
                  menuOpen={openMenuId === habit.id}
                  onToggleMenu={toggleMenu}
                  onEdit={onEdit}
                />
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}
