import { describe, expect, it } from 'vitest'
import type { LogIndex } from './logs'
import { getRankForLevel, getNextRank } from './ranks'
import type { XpHabit } from './xp'
import { calculateXp, levelFromXp, XP_PER_DONE_LOG, XP_PER_PERFECT_DAY, xpProgress } from './xp'

const DAILY = [0, 1, 2, 3, 4, 5, 6]

function habit(overrides: Partial<XpHabit> = {}): XpHabit {
  return {
    id: overrides.id ?? 'habit-1',
    days: overrides.days ?? DAILY,
    createdOn: overrides.createdOn ?? '2026-11-01',
    target: overrides.target ?? 1,
    archivedAt: overrides.archivedAt ?? null,
    deletedAt: overrides.deletedAt ?? null,
  }
}

function dayLogs(date: string, entries: Record<string, 'done' | 'skipped' | 'missed'>): LogIndex {
  return { [date]: entries }
}

describe('derive XP', () => {
  it('awards 10 per done log and 25 for a perfect day', () => {
    const h = habit()
    const result = calculateXp([h], dayLogs('2026-11-27', { 'habit-1': 'done' }))

    expect(result.doneLogs).toBe(1)
    expect(result.perfectDays).toBe(1)
    expect(result.xp).toBe(XP_PER_DONE_LOG + XP_PER_PERFECT_DAY)
    expect(result.level).toBe(1)
  })

  it('does not award a perfect day when only some scheduled habits are done', () => {
    const first = habit({ id: 'first' })
    const second = habit({ id: 'second' })
    const result = calculateXp([first, second], dayLogs('2026-11-27', { first: 'done' }))

    expect(result.doneLogs).toBe(1)
    expect(result.perfectDays).toBe(0)
    expect(result.xp).toBe(10)
  })

  it('requires at least one scheduled habit for a perfect day', () => {
    const h = habit({ days: [1] }) // Monday only
    const result = calculateXp([h], dayLogs('2026-11-27', { 'habit-1': 'done' }))

    expect(result.doneLogs).toBe(0)
    expect(result.perfectDays).toBe(0)
    expect(result.xp).toBe(0)
  })

  it('counts done logs on scheduled days only', () => {
    const h = habit({ days: [4] }) // Thursday only
    const result = calculateXp([h], dayLogs('2026-11-26', { 'habit-1': 'done' }))

    expect(result.xp).toBe(35)
  })

  it('keeps archived habits in XP', () => {
    const h = habit({ archivedAt: '2026-11-27T00:00:00.000Z' })
    const result = calculateXp([h], dayLogs('2026-11-27', { 'habit-1': 'done' }))

    expect(result.xp).toBe(35)
  })

  it('excludes soft-deleted habits', () => {
    const h = habit({ deletedAt: '2026-11-27T00:00:00.000Z' })
    const result = calculateXp([h], dayLogs('2026-11-27', { 'habit-1': 'done' }))

    expect(result.xp).toBe(0)
    expect(result.doneLogs).toBe(0)
  })

  it('ignores unknown date keys and future logs when today is supplied', () => {
    const h = habit()
    const logs: LogIndex = {
      'not-a-date': { 'habit-1': 'done' },
      '2026-11-28': { 'habit-1': 'done' },
      '2026-11-27': { 'habit-1': 'done' },
    }

    expect(calculateXp([h], logs, '2026-11-27').xp).toBe(35)
  })

  it('treats skipped and missed as not done', () => {
    const h = habit()
    const result = calculateXp([h], dayLogs('2026-11-27', { 'habit-1': 'skipped' }))
    expect(result.xp).toBe(0)

    const missed = calculateXp([h], dayLogs('2026-11-27', { 'habit-1': 'missed' }))
    expect(missed.xp).toBe(0)
  })

  it('reaches level 2 with 100 XP from ten non-perfect done logs', () => {
    const first = habit({ id: 'first' })
    const second = habit({ id: 'second' })
    const logs: LogIndex = {}
    for (let day = 18; day <= 27; day += 1) {
      logs[`2026-11-${day}`] = { first: 'done' }
    }

    const result = calculateXp([first, second], logs)
    expect(result.xp).toBe(100)
    expect(result.perfectDays).toBe(0)
    expect(result.level).toBe(2)
  })
})

describe('level boundaries', () => {
  it('maps XP to levels exactly at 0/99/100/199/200', () => {
    expect(levelFromXp(0)).toBe(1)
    expect(levelFromXp(99)).toBe(1)
    expect(levelFromXp(100)).toBe(2)
    expect(levelFromXp(199)).toBe(2)
    expect(levelFromXp(200)).toBe(3)
    expect(levelFromXp(-50)).toBe(1)
    expect(levelFromXp(Number.NaN)).toBe(1)
  })

  it('reports progress inside the current level', () => {
    expect(xpProgress(0)).toEqual({ current: 0, needed: 100, percent: 0 })
    expect(xpProgress(99)).toEqual({ current: 99, needed: 100, percent: 99 })
    expect(xpProgress(100)).toEqual({ current: 0, needed: 100, percent: 0 })
    expect(xpProgress(145)).toEqual({ current: 45, needed: 100, percent: 45 })
  })
})

describe('rank thresholds', () => {
  it('selects the rank at levels 1, 2, 4, 6 and 10', () => {
    expect(getRankForLevel(1).title).toBe('Pemula Bangkit')
    expect(getRankForLevel(2).title).toBe('Pejuang Konsisten')
    expect(getRankForLevel(3).title).toBe('Pejuang Konsisten')
    expect(getRankForLevel(4).title).toBe('Ksatria Fokus')
    expect(getRankForLevel(5).title).toBe('Ksatria Fokus')
    expect(getRankForLevel(6).title).toBe('Master Produktivitas')
    expect(getRankForLevel(9).title).toBe('Master Produktivitas')
    expect(getRankForLevel(10).title).toBe('Legenda 2027')
    expect(getRankForLevel(99).title).toBe('Legenda 2027')
  })

  it('finds the next rank and ends at the top', () => {
    expect(getNextRank(1)?.title).toBe('Pejuang Konsisten')
    expect(getNextRank(4)?.title).toBe('Master Produktivitas')
    expect(getNextRank(10)).toBeNull()
  })
})
