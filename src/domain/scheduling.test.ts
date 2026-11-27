import { describe, expect, it } from 'vitest'
import type { ScheduledHabit } from './schemas'
import {
  activeForCalculations,
  dedupeDays,
  isEveryday,
  isScheduledOn,
  scheduledHabitsOn,
} from './scheduling'

const habit = (overrides: Partial<ScheduledHabit> = {}): ScheduledHabit => ({
  id: 'h-1',
  days: [0, 1, 2, 3, 4, 5, 6],
  createdOn: '2026-11-01',
  archivedAt: null,
  deletedAt: null,
  ...overrides,
})

describe('isScheduledOn', () => {
  it('respects createdOn and weekday membership', () => {
    const h = habit({ days: [2, 4, 0], createdOn: '2026-11-03' }) // Tue/Thu/Sun from 3 Nov (Tue)
    expect(isScheduledOn(h, '2026-11-03')).toBe(true) // Tuesday
    expect(isScheduledOn(h, '2026-11-01')).toBe(false) // before createdOn (Sunday)
    expect(isScheduledOn(h, '2026-11-04')).toBe(false) // Wednesday is not a run day
  })

  it('ignores weekdays not in days', () => {
    const h = habit({ days: [1] }) // Monday only; 2026-11-02 is Monday, 2026-11-03 Tuesday
    expect(isScheduledOn(h, '2026-11-02')).toBe(true)
    expect(isScheduledOn(h, '2026-11-03')).toBe(false)
  })
})

describe('scheduledHabitsOn', () => {
  it('filters habits scheduled on the date', () => {
    const daily = habit({ id: 'daily' })
    const mondayOnly = habit({ id: 'mon', days: [1] })
    const habits = [daily, mondayOnly]

    expect(scheduledHabitsOn(habits, '2026-11-02')).toEqual([daily, mondayOnly]) // Monday
    expect(scheduledHabitsOn(habits, '2026-11-03')).toEqual([daily]) // Tuesday
  })
})

describe('activeForCalculations', () => {
  it('keeps archived habits but drops soft-deleted ones', () => {
    const archived = habit({ id: 'a', archivedAt: '2026-11-01T00:00:00.000Z' })
    const deleted = habit({ id: 'd', deletedAt: '2026-11-01T00:00:00.000Z' })
    const active = habit({ id: 'x' })

    expect(activeForCalculations([archived, deleted, active])).toEqual([archived, active])
  })
})

describe('dedupeDays', () => {
  it('deduplicates, sorts, and rejects out-of-range values', () => {
    expect(dedupeDays([6, 0, 0, 1, 6, 7, -1, 2])).toEqual([0, 1, 2, 6])
    expect(dedupeDays([])).toEqual([])
  })
})

describe('isEveryday', () => {
  it('is true only when all seven weekdays are present', () => {
    expect(isEveryday([0, 1, 2, 3, 4, 5, 6])).toBe(true)
    expect(isEveryday([1, 2, 3, 4, 5])).toBe(false)
    expect(isEveryday([0, 0, 1, 1, 2, 2, 3])).toBe(false)
  })
})
