import { describe, expect, it } from 'vitest'
import { addDays, weekday } from '@/lib/date'
import type { DateKey } from '@/lib/date'
import type { LogIndex, RawLogEntry } from './logs'
import type { StatsHabit } from './stats'
import {
  buildHeatmap,
  buildWeeklyBars,
  calculateCompletionRate,
  calculateHabitStats,
} from './stats'

const TODAY: DateKey = '2026-11-27' // a Friday
const THIS_MONDAY = '2026-11-23'
const GRID_START = '2026-08-31' // Monday, 12 weeks before this week

const EVERYDAY = [0, 1, 2, 3, 4, 5, 6]

function makeHabit(overrides: Partial<StatsHabit> = {}): StatsHabit {
  return { id: 'air', days: EVERYDAY, createdOn: '2026-01-01', target: 1, ...overrides }
}

const yesterday = addDays(TODAY, -1)

/** Logs for one habit on the `count` days ending at `from` (going back in time). */
function streakOfLogs(
  habitId: string,
  from: DateKey,
  count: number,
  entry: RawLogEntry = 'done',
): LogIndex {
  const index: LogIndex = {}
  for (let offset = 0; offset < count; offset += 1) {
    index[addDays(from, -offset)] = { [habitId]: entry }
  }
  return index
}

function cellsOn(dateKey: DateKey) {
  return (cell: { dateKey: DateKey }) => cell.dateKey === dateKey
}

describe('buildHeatmap shape', () => {
  it('returns 13 Monday-first columns: 91 cells from Monday to Sunday', () => {
    const cells = buildHeatmap([], {}, TODAY)
    expect(cells).toHaveLength(13 * 7)
    expect(cells[0]?.dateKey).toBe(GRID_START)
    expect(cells.at(-1)?.dateKey).toBe('2026-11-29')
    expect(cells.slice(0, 7).map((cell) => weekday(cell.dateKey))).toEqual([1, 2, 3, 4, 5, 6, 0])
    // Every 7th cell starts a column and is a Monday.
    expect(
      cells.filter((_, index) => index % 7 === 0).map((cell) => weekday(cell.dateKey)),
    ).toEqual(Array.from({ length: 13 }, () => 1))
  })

  it('accepts a custom number of weeks', () => {
    const cells = buildHeatmap([], {}, TODAY, 1)
    expect(cells.map((cell) => cell.dateKey)).toEqual([
      THIS_MONDAY,
      '2026-11-24',
      '2026-11-25',
      yesterday,
      TODAY,
      '2026-11-28',
      '2026-11-29',
    ])
  })

  it('throws for a non-positive or fractional week count', () => {
    for (const weeks of [0, -1, 2.5, Number.NaN]) {
      expect(() => buildHeatmap([], {}, TODAY, weeks)).toThrow(RangeError)
    }
  })
})

describe('buildHeatmap states', () => {
  it('marks future days as future with nothing scheduled', () => {
    const cells = buildHeatmap([makeHabit()], {}, TODAY)
    const future = cells.filter((cell) => cell.isFuture)
    expect(future.map((cell) => cell.dateKey)).toEqual(['2026-11-28', '2026-11-29'])
    for (const cell of future) {
      expect(cell).toMatchObject({
        state: 'future',
        scheduledCount: 0,
        doneCount: 0,
        ratio: 0,
        isToday: false,
      })
    }
  })

  it('treats an unlogged today as in progress, not a miss', () => {
    const [air, baca] = [makeHabit(), makeHabit({ id: 'baca' })]
    const cells = buildHeatmap([air, baca], { [TODAY]: { air: 'done' } }, TODAY)
    const today = cells.find(cellsOn(TODAY))
    expect(today).toMatchObject({
      isToday: true,
      state: 'in-progress',
      scheduledCount: 2,
      doneCount: 1,
    })
  })

  it('resolves today once every scheduled habit has a log', () => {
    const habit = makeHabit()
    const resolve = (entry: RawLogEntry) =>
      buildHeatmap([habit], { [TODAY]: { air: entry } }, TODAY).find(cellsOn(TODAY))?.state
    expect(resolve('done')).toBe('complete')
    expect(resolve({ status: 'done', count: 1 })).toBe('complete')
    expect(resolve('missed')).toBe('miss')
    expect(resolve('skipped')).toBe('skipped')
    // An unknown status counts as "no log", so the day is still open.
    expect(resolve('nonsense')).toBe('in-progress')
  })

  it('classifies past days as miss, partial, complete, skipped or no-target', () => {
    const [air, baca] = [makeHabit(), makeHabit({ id: 'baca' })]
    const cells = buildHeatmap(
      [air, baca],
      {
        '2026-11-20': { air: 'done' },
        '2026-11-21': { air: 'done', baca: 'done' },
        '2026-11-22': { air: 'skipped', baca: 'skipped' },
        '2026-11-23': { air: 'done', baca: 'skipped' },
      },
      TODAY,
    )
    const on = (dateKey: DateKey) => cells.find(cellsOn(dateKey))

    expect(on('2026-11-19')).toMatchObject({
      state: 'miss',
      scheduledCount: 2,
      doneCount: 0,
      ratio: 0,
    })
    expect(on('2026-11-20')).toMatchObject({ state: 'partial', doneCount: 1, ratio: 0.5 })
    expect(on('2026-11-21')).toMatchObject({
      state: 'complete',
      doneCount: 2,
      activeTarget: 2,
      ratio: 1,
    })
    expect(on('2026-11-22')).toMatchObject({
      state: 'skipped',
      skippedCount: 2,
      activeTarget: 0,
      ratio: 0,
    })
    // A skipped habit leaves the target, so the day is still complete.
    expect(on('2026-11-23')).toMatchObject({
      state: 'complete',
      scheduledCount: 2,
      doneCount: 1,
      skippedCount: 1,
      activeTarget: 1,
      ratio: 1,
    })
  })

  it('leaves days no-target when no habit is scheduled', () => {
    const mondaysOnly = makeHabit({ days: [1] })
    const cells = buildHeatmap([mondaysOnly], {}, TODAY)
    // Monday is scheduled (and unlogged, so a miss); the other days are no-target.
    expect(cells.find(cellsOn(THIS_MONDAY))).toMatchObject({ state: 'miss', scheduledCount: 1 })
    expect(cells.find(cellsOn('2026-11-24'))).toMatchObject({
      state: 'no-target',
      scheduledCount: 0,
    })

    const empty = buildHeatmap([], {}, TODAY)
    expect(empty.filter((cell) => !cell.isFuture).every((cell) => cell.state === 'no-target')).toBe(
      true,
    )
  })

  it('ignores days before a habit was created', () => {
    const late = makeHabit({ createdOn: '2026-11-20' })
    const cells = buildHeatmap([late], {}, TODAY)
    expect(cells.find(cellsOn('2026-11-19'))?.state).toBe('no-target')
    expect(cells.find(cellsOn('2026-11-20'))?.state).toBe('miss')
    expect(cells.filter((cell) => cell.scheduledCount === 1)).toHaveLength(
      cells.filter((cell) => cell.dateKey >= '2026-11-20' && !cell.isFuture).length,
    )
  })

  it('counts archived habits but not soft-deleted ones', () => {
    const archived = makeHabit({ id: 'arsip', archivedAt: '2026-11-26T00:00:00.000Z' })
    const deleted = makeHabit({ id: 'hapus', deletedAt: '2026-11-26T00:00:00.000Z' })
    const cells = buildHeatmap([archived, deleted], {}, TODAY)
    expect(cells.find(cellsOn(yesterday))).toMatchObject({ scheduledCount: 1, state: 'miss' })
  })
})

describe('calculateCompletionRate', () => {
  it('is 100% over a fully completed 30-day window', () => {
    const habit = makeHabit()
    expect(calculateCompletionRate([habit], streakOfLogs('air', TODAY, 30), TODAY)).toEqual({
      rate: 100,
      done: 30,
      total: 30,
      days: 30,
    })
  })

  it('excludes today until every scheduled habit is logged', () => {
    const habits = [makeHabit(), makeHabit({ id: 'baca' })]
    const logs = streakOfLogs('air', yesterday, 29)
    const baca = streakOfLogs('baca', yesterday, 29)
    for (const [dateKey, bucket] of Object.entries(baca))
      logs[dateKey] = { ...logs[dateKey], ...bucket }

    const openToday = { ...logs, [TODAY]: { air: 'done' } }
    expect(calculateCompletionRate(habits, openToday, TODAY)).toMatchObject({
      rate: 100,
      done: 58,
      total: 58,
    })

    const closedToday = { ...logs, [TODAY]: { air: 'done', baca: 'missed' } }
    expect(calculateCompletionRate(habits, closedToday, TODAY)).toMatchObject({
      rate: 98,
      done: 59,
      total: 60,
    })
  })

  it('leaves skipped habits out of the denominator', () => {
    const habit = makeHabit()
    const logs = {
      [yesterday]: { air: 'skipped' },
      [addDays(TODAY, -2)]: { air: 'done' },
      [addDays(TODAY, -3)]: { air: 'missed' },
    }
    // Today is unlogged and therefore excluded from the 4-day window.
    expect(calculateCompletionRate([habit], logs, TODAY, 4)).toEqual({
      rate: 50,
      done: 1,
      total: 2,
      days: 4,
    })
  })

  it('rounds the rate to a whole percent', () => {
    const habits = [makeHabit(), makeHabit({ id: 'baca' }), makeHabit({ id: 'tulis' })]
    const logs = { [TODAY]: { air: 'done', baca: 'missed', tulis: 'done' } }
    expect(calculateCompletionRate(habits, logs, TODAY, 1)).toMatchObject({
      rate: 67,
      done: 2,
      total: 3,
    })
  })

  it('returns zero when nothing is scheduled, and counts an unlogged history as misses', () => {
    expect(calculateCompletionRate([], {}, TODAY)).toEqual({ rate: 0, done: 0, total: 0, days: 30 })
    // Today is still open; every other day of the window is a miss.
    expect(calculateCompletionRate([makeHabit()], {}, TODAY)).toEqual({
      rate: 0,
      done: 0,
      total: 29,
      days: 30,
    })
  })

  it('only counts scheduled days inside the window', () => {
    const mondaysOnly = makeHabit({ days: [1] })
    const logs = { [THIS_MONDAY]: { air: 'done' } }
    expect(calculateCompletionRate([mondaysOnly], logs, TODAY, 7)).toEqual({
      rate: 100,
      done: 1,
      total: 1,
      days: 7,
    })

    const recent = makeHabit({ createdOn: addDays(TODAY, -4) })
    const full = streakOfLogs('air', TODAY, 5)
    expect(calculateCompletionRate([recent], full, TODAY)).toMatchObject({ done: 5, total: 5 })
  })

  it('ignores soft-deleted habits', () => {
    const deleted = makeHabit({ deletedAt: '2026-11-26T00:00:00.000Z' })
    expect(
      calculateCompletionRate([deleted], streakOfLogs('air', TODAY, 5), TODAY, 5),
    ).toMatchObject({
      total: 0,
    })
  })

  it('throws for a non-positive or fractional day count', () => {
    for (const days of [0, -3, 1.5]) {
      expect(() => calculateCompletionRate([makeHabit()], {}, TODAY, days)).toThrow(RangeError)
    }
  })
})

describe('calculateHabitStats', () => {
  it('summarises done, total and rate over the window with skipped and open days left out', () => {
    const habit = makeHabit({ createdOn: '2026-10-01' })
    const logs = {
      '2026-11-23': { air: 'missed' },
      '2026-11-24': { air: 'skipped' },
      '2026-11-25': { air: 'done' },
      [yesterday]: { air: 'done' },
    }
    expect(calculateHabitStats(habit, logs, TODAY, 5)).toEqual({
      habitId: 'air',
      rate: 67,
      done: 2,
      total: 3,
      days: 5,
      currentStreak: 2,
      bestStreak: 2,
    })
  })

  it('counts a logged today and keeps an unlogged today out of the total', () => {
    const habit = makeHabit({ createdOn: '2026-10-01' })
    const base = { '2026-11-25': { air: 'done' }, [yesterday]: { air: 'done' } }
    expect(
      calculateHabitStats(habit, { ...base, [TODAY]: { air: 'missed' } }, TODAY, 3),
    ).toMatchObject({ rate: 67, done: 2, total: 3, currentStreak: 0 })
    expect(calculateHabitStats(habit, base, TODAY, 3)).toMatchObject({
      rate: 100,
      done: 2,
      total: 2,
      currentStreak: 2,
    })
  })

  it('returns zeroes for a habit with no scheduled days in the window', () => {
    const future = makeHabit({ createdOn: '2026-12-01' })
    expect(calculateHabitStats(future, {}, TODAY, 7)).toEqual({
      habitId: 'air',
      rate: 0,
      done: 0,
      total: 0,
      days: 7,
      currentStreak: 0,
      bestStreak: 0,
    })
  })

  it('reports best streak independently of the current streak', () => {
    const habit = makeHabit({ createdOn: '2026-10-01' })
    const logs = {
      ...streakOfLogs('air', '2026-11-10', 4),
      '2026-11-11': { air: 'missed' },
    }
    expect(calculateHabitStats(habit, logs, TODAY, 30)).toMatchObject({
      currentStreak: 0,
      bestStreak: 4,
    })
  })

  it('throws for a non-positive or fractional day count', () => {
    for (const days of [0, -1, 2.5]) {
      expect(() => calculateHabitStats(makeHabit(), {}, TODAY, days)).toThrow(RangeError)
    }
  })
})

describe('buildWeeklyBars', () => {
  it('returns the 7 days ending today, oldest first, with Sunday-first Indonesian labels', () => {
    const bars = buildWeeklyBars([], {}, TODAY)
    expect(bars.map((bar) => [bar.dateKey, bar.label])).toEqual([
      ['2026-11-21', 'Sab'],
      ['2026-11-22', 'Min'],
      ['2026-11-23', 'Sen'],
      ['2026-11-24', 'Sel'],
      ['2026-11-25', 'Rab'],
      ['2026-11-26', 'Kam'],
      ['2026-11-27', 'Jum'],
    ])
    expect(bars.map((bar) => bar.isToday)).toEqual([false, false, false, false, false, false, true])
    expect(bars.every((bar) => bar.percent === 0 && bar.scheduled === 0)).toBe(true)
  })

  it('counts done over scheduled habits per day', () => {
    const habits = [makeHabit(), makeHabit({ id: 'baca' })]
    const logs = {
      [yesterday]: { air: 'done', baca: 'done' },
      [TODAY]: { air: 'done' },
      '2026-11-23': { baca: 'skipped' },
    }
    const bars = buildWeeklyBars(habits, logs, TODAY)
    expect(bars.at(-2)).toMatchObject({ done: 2, scheduled: 2, percent: 100 })
    // Skipped still counts as scheduled for the bar, and today is not excluded.
    expect(bars.at(-1)).toMatchObject({ done: 1, scheduled: 2, percent: 50 })
    expect(bars[2]).toMatchObject({ dateKey: '2026-11-23', done: 0, scheduled: 2, percent: 0 })
  })

  it('counts archived habits but not soft-deleted ones', () => {
    const archived = makeHabit({ id: 'arsip', archivedAt: '2026-11-26T00:00:00.000Z' })
    const deleted = makeHabit({ id: 'hapus', deletedAt: '2026-11-26T00:00:00.000Z' })
    const logs = { [TODAY]: { arsip: 'done', hapus: 'done' } }
    expect(buildWeeklyBars([archived, deleted], logs, TODAY).at(-1)).toMatchObject({
      done: 1,
      scheduled: 1,
      percent: 100,
    })
  })
})
