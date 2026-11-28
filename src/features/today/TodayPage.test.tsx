import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { addDays, todayKey } from '@/lib/date'
import { db } from '@/data/db'
import { createHabit, getLog } from '@/data/repositories'
import { ToastProvider } from '@/components/ui/Toast'
import { TodayPage } from './TodayPage'

const TODAY = todayKey()

/** Toasts stack; the newest one carries the latest feedback. */
async function newestToast() {
  const statuses = await screen.findAllByRole('status')
  return statuses.at(-1)
}

async function seedHabit(overrides: { target?: number; name?: string } = {}) {
  return createHabit({
    name: overrides.name ?? 'Minum air',
    timeOfDay: 'pagi',
    reminder: '07:00',
    color: 'blue',
    icon: '💧',
    days: [0, 1, 2, 3, 4, 5, 6],
    target: overrides.target ?? 1,
    unit: 'gelas',
    createdOn: addDays(TODAY, -30),
    kind: 'custom',
  })
}

function renderToday() {
  return render(
    <ToastProvider>
      <TodayPage />
    </ToastProvider>,
  )
}

describe('TodayPage check-in cycle', () => {
  beforeEach(async () => {
    await db.delete()
    await db.open()
  })

  it('toggles a plain habit done and back via the primary tap', async () => {
    const habit = await seedHabit()
    renderToday()
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: `${habit.name}: Tandai selesai` }))
    expect((await getLog(habit.id, TODAY))?.status).toBe('done')
    expect(await newestToast()).toHaveTextContent('+10 XP!')

    await user.click(screen.getByRole('button', { name: `${habit.name}: Batalkan selesai` }))
    expect(await getLog(habit.id, TODAY)).toBeNull()
  })

  it('increments a counter habit stepwise and completes it at target', async () => {
    const habit = await seedHabit({ target: 3 })
    renderToday()
    const user = userEvent.setup()

    const tap = () => screen.getByRole('button', { name: `${habit.name}: Tandai selesai` })
    await user.click(await screen.findByRole('button', { name: `${habit.name}: Tandai selesai` }))
    expect((await getLog(habit.id, TODAY))?.count).toBe(1)

    await user.click(tap())
    expect((await getLog(habit.id, TODAY))?.count).toBe(2)

    await user.click(tap())
    const final = await getLog(habit.id, TODAY)
    expect(final?.status).toBe('done')
    expect(final?.count).toBe(3)
    await waitFor(() => {
      const texts = screen.getAllByRole('status').map((element) => element.textContent ?? '')
      expect(texts.some((text) => text.includes('Target tercapai'))).toBe(true)
    })
  })

  it('sets an explicit status from the card menu', async () => {
    const habit = await seedHabit()
    renderToday()
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Opsi status dan edit' }))
    await user.click(screen.getByRole('button', { name: '❄️ Skip' }))

    const log = await getLog(habit.id, TODAY)
    expect(log?.status).toBe('skipped')
    expect(await newestToast()).toHaveTextContent('di-Skip')
  })

  it('shows the empty state and the reset pack creates six habits', async () => {
    renderToday()
    const user = userEvent.setup()

    expect(await screen.findByText('Mulai Lembaran Baru 2027')).toBeVisible()
    await user.click(screen.getByRole('button', { name: /Pakai paket reset/ }))

    await screen.findByText('Bangun sebelum 07:00')
    await waitFor(() =>
      expect(screen.getAllByRole('button', { name: /Tandai selesai/ })).toHaveLength(6),
    )
  })
})
