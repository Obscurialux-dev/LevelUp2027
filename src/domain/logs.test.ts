import { describe, expect, it } from 'vitest'
import type { LogIndex } from './logs'
import {
  countDone,
  getHabitLog,
  hasLog,
  habitLogsToIndex,
  isDayFullyLogged,
  normalizeLog,
} from './logs'

describe('normalizeLog', () => {
  it('maps missing entries to none', () => {
    expect(normalizeLog(undefined, 1)).toEqual({ status: 'none', count: 0, target: 1 })
    expect(normalizeLog(null, 3)).toEqual({ status: 'none', count: 0, target: 3 })
  })

  it('maps bare-string MVP logs (done => target count)', () => {
    expect(normalizeLog('done', 5)).toEqual({ status: 'done', count: 5, target: 5 })
    expect(normalizeLog('skipped', 5)).toEqual({ status: 'skipped', count: 0, target: 5 })
    expect(normalizeLog('missed', 5)).toEqual({ status: 'missed', count: 0, target: 5 })
    expect(normalizeLog('garbage', 5)).toEqual({ status: 'none', count: 0, target: 5 })
  })

  it('normalizes object logs and clamps the target', () => {
    expect(normalizeLog({ status: 'done', count: 2 }, 3)).toEqual({
      status: 'done',
      count: 2,
      target: 3,
    })
    expect(normalizeLog({ status: 'done' as unknown, count: 'x' }, 0)).toEqual({
      status: 'done',
      count: 0,
      target: 1,
    })
    expect(normalizeLog({ count: 9 }, 4)).toEqual({ status: 'none', count: 9, target: 4 })
    expect(normalizeLog({ status: 'done', count: -5 }, 2)).toEqual({
      status: 'done',
      count: 0,
      target: 2,
    })
  })
})

describe('getHabitLog', () => {
  const logs: LogIndex = {
    '2026-11-27': { 'h-1': { status: 'done', count: 2 } },
  }

  it('reads an existing log', () => {
    expect(getHabitLog(logs, '2026-11-27', 'h-1', 10)).toEqual({
      status: 'done',
      count: 2,
      target: 10,
    })
  })

  it('returns none for missing date or habit', () => {
    expect(getHabitLog(logs, '2026-11-28', 'h-1', 10).status).toBe('none')
    expect(getHabitLog(logs, '2026-11-27', 'h-2', 10).status).toBe('none')
  })
})

describe('habitLogsToIndex', () => {
  it('converts rows to the date-bucket map shape', () => {
    const rows = [
      { habitId: 'a', logDate: '2026-11-27', status: 'done', count: 1 },
      { habitId: 'b', logDate: '2026-11-27', status: 'skipped', count: 0 },
      { habitId: 'a', logDate: '2026-11-28', status: 'missed', count: 0 },
    ]
    expect(habitLogsToIndex(rows)).toEqual({
      '2026-11-27': { a: { status: 'done', count: 1 }, b: { status: 'skipped', count: 0 } },
      '2026-11-28': { a: { status: 'missed', count: 0 } },
    })
  })
})

describe('hasLog / isDayFullyLogged / countDone', () => {
  const logs: LogIndex = {
    '2026-11-27': {
      a: { status: 'done', count: 1 },
      b: { status: 'skipped', count: 0 },
    },
  }
  const habits = [
    { id: 'a', target: 1 },
    { id: 'b', target: 1 },
    { id: 'c', target: 1 },
  ]

  it('hasLog reports any logged status', () => {
    expect(hasLog(logs, '2026-11-27', 'a')).toBe(true)
    expect(hasLog(logs, '2026-11-27', 'c')).toBe(false)
  })

  it('isDayFullyLogged requires every habit to have a log', () => {
    expect(isDayFullyLogged(logs, '2026-11-27', ['a', 'b'])).toBe(true)
    expect(isDayFullyLogged(logs, '2026-11-27', ['a', 'c'])).toBe(false)
  })

  it('countDone counts done logs only', () => {
    expect(countDone(logs, '2026-11-27', habits)).toBe(1)
  })
})
