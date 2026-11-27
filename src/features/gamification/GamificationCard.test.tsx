import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { addDays, todayKey } from '@/lib/date'
import { db } from '@/data/db'
import { createHabit, setLog } from '@/data/repositories'
import { ToastProvider } from '@/components/ui/Toast'
import { GamificationCard } from './GamificationCard'

const TODAY = todayKey()

async function seedXp(doneDays: number) {
  const habit = await createHabit({
    name: 'Habit',
    timeOfDay: 'pagi',
    reminder: '07:00',
    color: 'indigo',
    icon: '🎯',
    days: [0, 1, 2, 3, 4, 5, 6],
    target: 1,
    unit: '',
    createdOn: addDays(TODAY, -60),
    kind: 'custom',
  })
  for (let offset = 1; offset <= doneDays; offset += 1) {
    await setLog({ habitId: habit.id, logDate: addDays(TODAY, -offset), status: 'done' })
  }
  return habit
}

function renderCard() {
  return render(
    <ToastProvider>
      <GamificationCard />
    </ToastProvider>,
  )
}

describe('level-up toast', () => {
  beforeEach(async () => {
    await db.delete()
    await db.open()
  })

  it('fires exactly once when a check-in pushes XP across the level boundary', async () => {
    // 2 done days = 2×10 XP + 2×25 perfect-day bonus = 70 XP → Level 1.
    const habit = await seedXp(2)
    renderCard()

    expect(await screen.findByText('Lv.1 • Pemula Bangkit')).toBeVisible()
    expect(screen.queryByRole('status')).toBeNull()

    // +35 XP → 105 XP → Level 2. The toast names the new level exactly once.
    await setLog({ habitId: habit.id, logDate: addDays(TODAY, -3), status: 'done' })

    expect(await screen.findByRole('status')).toHaveTextContent(
      '🎉 Naik level! Kamu sekarang Level 2!',
    )
    expect(await screen.findByText('Lv.2 • Pejuang Konsisten')).toBeVisible()
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(screen.getAllByRole('status')).toHaveLength(1)
  })
})
