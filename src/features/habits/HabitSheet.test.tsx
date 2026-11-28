import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '@/data/db'
import { listHabits } from '@/data/repositories'
import { ToastProvider } from '@/components/ui/Toast'
import { HabitSheet } from './HabitSheet'

function renderSheet(editing: null = null) {
  return render(
    <ToastProvider>
      <HabitSheet open editing={editing} onClose={() => {}} />
    </ToastProvider>,
  )
}

describe('HabitSheet create flow', () => {
  beforeEach(async () => {
    await db.delete()
    await db.open()
  })

  it('creates a custom habit with unselected weekdays removed', async () => {
    renderSheet()
    const user = userEvent.setup()

    await user.type(await screen.findByLabelText('1. Nama Kebiasaan *'), 'Lari pagi')
    await user.click(screen.getByRole('button', { name: 'Hari tertentu' }))
    // Custom mode starts from all 7 days (MVP parity); clicking a chip removes it.
    await user.click(screen.getByRole('button', { name: 'Sen' }))
    await user.click(screen.getByRole('button', { name: 'Rab' }))
    await user.click(screen.getByRole('button', { name: 'Simpan Target Kebiasaan' }))

    const habits = await listHabits()
    expect(habits).toHaveLength(1)
    expect(habits[0]).toMatchObject({
      name: 'Lari pagi',
      days: [0, 2, 4, 5, 6],
      kind: 'custom',
      target: 1,
    })
  })

  it('rejects an empty name and writes nothing', async () => {
    renderSheet()
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Simpan Target Kebiasaan' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Nama kebiasaan wajib diisi')
    expect(await listHabits()).toHaveLength(0)
  })

  it('adds a template instantly with its templateId and target', async () => {
    renderSheet()
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: /Minum air \(8 gelas\)/ }))

    const habits = await listHabits()
    expect(habits).toHaveLength(1)
    expect(habits[0]).toMatchObject({
      templateId: 'water',
      target: 8,
      unit: 'gelas',
      kind: 'custom',
    })
  })
})
