import { describe, expect, it } from 'vitest'
import { addDays, diffCalendarDays } from '@/lib/date'
import type { LogIndex } from './logs'
import {
  calculateBestStreak,
  calculateGlobalBestStreak,
  calculateGlobalCurrentStreak,
  calculateHabitStreak,
} from './streak'

const DAILY = [0, 1, 2, 3, 4, 5, 6]

function habit(overrides: Partial<{ id: string; days: number[]; createdOn: string }> = {}) {
  return {
    id: overrides.id ?? 'habit-1',
    days: overrides.days ?? DAILY,
    createdOn: overrides.createdOn ?? '2026-11-01',
  }
}

function logsFor(habitId: string, entries: Record<string, string>): LogIndex {
  const index: LogIndex = {}
  for (const [date, status] of Object.entries(entries)) {
    index[date] = { [habitId]: status }
  }
  return index
}

describe('current streak', () => {
  it('counts done days and treats skipped as neutral', () => {
    const h = habit()
    const logs = logsFor(h.id, {
      '2026-11-24': 'done',
      '2026-11-25': 'done',
      '2026-11-26': 'skipped',
      '2026-11-27': 'done',
    })

    expect(calculateHabitStreak(h, logs, '2026-11-27')).toBe(3)
  })

  it('does not break when today is not logged yet', () => {
    const h = habit()
    const logs = logsFor(h.id, { '2026-11-25': 'done', '2026-11-26': 'done' })

    expect(calculateHabitStreak(h, logs, '2026-11-27')).toBe(2)
  })

  it('breaks on a missed past day and on an explicit missed today', () => {
    const h = habit()
    const previous = logsFor(h.id, {
      '2026-11-24': 'done',
      '2026-11-25': 'missed',
      '2026-11-26': 'done',
    })
    expect(calculateHabitStreak(h, previous, '2026-11-27')).toBe(1)

    const todayMissed = logsFor(h.id, { '2026-11-26': 'done', '2026-11-27': 'missed' })
    expect(calculateHabitStreak(h, todayMissed, '2026-11-27')).toBe(0)
  })

  it('ignores non-scheduled weekdays', () => {
    const h = habit({ days: [1], createdOn: '2026-11-01' })
    const logs = logsFor(h.id, { '2026-11-23': 'done' })

    // 2026-11-27 is Friday; only Monday 23 Nov is scheduled.
    expect(calculateHabitStreak(h, logs, '2026-11-27')).toBe(1)
  })

  it('starts at createdOn and ignores older history', () => {
    const h = habit({ createdOn: '2026-11-25' })
    const logs = logsFor(h.id, {
      '2026-11-23': 'done',
      '2026-11-24': 'done',
      '2026-11-25': 'done',
      '2026-11-26': 'done',
      '2026-11-27': 'done',
    })

    expect(calculateHabitStreak(h, logs, '2026-11-27')).toBe(3)
  })

  it('handles a habit created mid-week with a custom schedule', () => {
    const h = habit({ days: [1, 3, 5], createdOn: '2026-11-25' })
    const logs = logsFor(h.id, { '2026-11-25': 'done', '2026-11-27': 'done' })

    expect(calculateHabitStreak(h, logs, '2026-11-27')).toBe(2)
  })

  it('returns zero for a future-created habit', () => {
    const h = habit({ createdOn: '2026-12-01' })
    expect(calculateHabitStreak(h, logsFor(h.id, {}), '2026-11-27')).toBe(0)
  })

  it('has no 730-day cap', () => {
    const createdOn = '2022-01-01'
    const today = '2026-11-27'
    const h = habit({ createdOn })
    const logs: LogIndex = {}
    let cursor = createdOn
    while (cursor <= today) {
      logs[cursor] = { [h.id]: 'done' }
      cursor = addDays(cursor, 1)
    }
    const expected = diffCalendarDays(today, createdOn) + 1
    expect(expected).toBeGreaterThan(730)

    expect(calculateHabitStreak(h, logs, today)).toBe(expected)
  })
})

describe('best streak', () => {
  it('finds the longest done run and keeps skipped neutral', () => {
    const h = habit()
    const logs = logsFor(h.id, {
      '2026-11-20': 'done',
      '2026-11-21': 'done',
      '2026-11-22': 'done',
      '2026-11-23': 'missed',
      '2026-11-24': 'done',
      '2026-11-25': 'skipped',
      '2026-11-26': 'done',
      '2026-11-27': 'done',
    })

    expect(calculateBestStreak(h, logs, '2026-11-27')).toBe(3)
  })

  it('does not count an unlogged today as the end of the best streak', () => {
    const h = habit()
    const logs = logsFor(h.id, {
      '2026-11-24': 'done',
      '2026-11-25': 'done',
      '2026-11-26': 'done',
    })

    expect(calculateBestStreak(h, logs, '2026-11-27')).toBe(3)
  })

  it('computes global best and current streaks', () => {
    const first = habit({ id: 'first' })
    const second = habit({ id: 'second', days: [1], createdOn: '2026-11-01' })
    const logs: LogIndex = {
      '2026-11-23': { first: 'done', second: 'done' },
      '2026-11-24': { first: 'done' },
      '2026-11-25': { first: 'done' },
      '2026-11-26': { first: 'done' },
      '2026-11-27': { first: 'done' },
    }

    expect(calculateGlobalBestStreak([first, second], logs, '2026-11-27')).toBe(5)
    expect(calculateGlobalCurrentStreak([first, second], logs, '2026-11-27')).toBe(5)
  })
})
