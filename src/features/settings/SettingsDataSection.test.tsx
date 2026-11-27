import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '@/data/db'
import { listAllLogs, listHabits } from '@/data/repositories'
import { ToastProvider } from '@/components/ui/Toast'
import { SettingsDataSection } from './SettingsDataSection'

const MVP_FIXTURE = JSON.stringify({
  habits: [
    {
      id: 'h_1700000000000_101',
      name: 'Minum air',
      timeOfDay: 'Pagi',
      reminder: '08:00',
      color: 'blue',
      icon: '💧',
      days: [0, 1, 2, 3, 4, 5, 6],
      target: 8,
      unit: 'gelas',
      createdAt: '2026-11-02',
    },
    {
      id: 'h_1700000000001_102',
      name: 'Lari pagi',
      timeOfDay: 'Pagi',
      reminder: '05:30',
      color: 'emerald',
      icon: '🏃',
      days: [0, 2, 4],
      target: 1,
      unit: '',
      createdAt: '2026-11-02',
      isMarathonRun: true,
    },
  ],
  logs: {
    '2026-11-26': { h_1700000000000_101: 'done', h_1700000000001_102: 'done' },
  },
  theme: 'dark',
  soundEnabled: false,
  nickname: 'Budi',
  marathonStartDate: '2026-11-30',
})

describe('import from MVP JSON', () => {
  beforeEach(async () => {
    await db.delete()
    await db.open()
  })

  it('previews counts, imports, and maps flags/kind and bare-string logs', async () => {
    render(
      <ToastProvider>
        <SettingsDataSection />
      </ToastProvider>,
    )
    const user = userEvent.setup()

    // fireEvent: user-event would treat the JSON braces as key modifiers.
    fireEvent.change(screen.getByLabelText(/Tempel JSON MVP/), {
      target: { value: MVP_FIXTURE },
    })
    await user.click(screen.getByRole('button', { name: 'Pratinjau' }))

    expect(await screen.findByText('2 kebiasaan • 2 log • 0 jurnal • 0 gerbang')).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Impor Sekarang' }))

    const habits = await listHabits()
    expect(habits).toHaveLength(2)
    const byName = Object.fromEntries(habits.map((habit) => [habit.name, habit]))
    expect(byName['Minum air']?.kind).toBe('custom')
    expect(byName['Lari pagi']?.kind).toBe('marathon_run')

    const logs = await listAllLogs()
    expect(logs).toHaveLength(2)
    // Bare-string 'done' logs take the habit target as count.
    expect(logs.find((log) => log.habitId === byName['Minum air']?.id)?.count).toBe(8)
  })

  it('reports a failed import without writing for garbage input', async () => {
    render(
      <ToastProvider>
        <SettingsDataSection />
      </ToastProvider>,
    )
    const user = userEvent.setup()

    fireEvent.change(screen.getByLabelText(/Tempel JSON MVP/), {
      target: { value: 'not json at all' },
    })
    await user.click(screen.getByRole('button', { name: 'Pratinjau' }))

    expect(await screen.findByText('Payload bukan objek state MVP yang valid.')).toBeVisible()
    expect(await listHabits()).toHaveLength(0)
    expect(screen.queryByRole('button', { name: 'Impor Sekarang' })).toBeNull()
  })
})
