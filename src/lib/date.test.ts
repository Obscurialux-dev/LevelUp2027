import { describe, expect, it } from 'vitest'
import {
  addDays,
  clampDateKey,
  compareDateKeys,
  diffCalendarDays,
  endOfWeek,
  formatDateKey,
  formatDayMonthId,
  formatLongDateId,
  formatWeekRangeId,
  isDateKeyBefore,
  isValidDateKey,
  parseDateKey,
  rangeDays,
  startOfWeek,
  todayKey,
  todayKeyInTimeZone,
  weekday,
} from './date'

describe('date keys', () => {
  it('formats using local calendar components', () => {
    expect(formatDateKey(new Date(2026, 10, 30, 23, 59))).toBe('2026-11-30')
    expect(formatDateKey(new Date(2026, 0, 1, 0, 0))).toBe('2026-01-01')
  })

  it('parses a key back to local midnight', () => {
    const date = parseDateKey('2026-11-30')
    expect(date.getFullYear()).toBe(2026)
    expect(date.getMonth()).toBe(10)
    expect(date.getDate()).toBe(30)
    expect(date.getHours()).toBe(0)
  })

  it('rejects impossible keys instead of rolling over', () => {
    expect(isValidDateKey('2026-02-30')).toBe(false)
    expect(isValidDateKey('2026-13-01')).toBe(false)
    expect(isValidDateKey('2026-00-10')).toBe(false)
    expect(isValidDateKey('30-11-2026')).toBe(false)
    expect(isValidDateKey(null)).toBe(false)
    expect(isValidDateKey('2028-02-29')).toBe(true)
    expect(() => parseDateKey('2026-02-30')).toThrow(RangeError)
  })

  it('adds days across month, year and leap-day boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31')
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(addDays('2028-02-29', 1)).toBe('2028-03-01')
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01')
  })

  it('counts whole calendar days across DST-like boundaries', () => {
    expect(diffCalendarDays('2026-03-09', '2026-03-07')).toBe(2)
    expect(diffCalendarDays('2026-11-30', '2026-11-30')).toBe(0)
    expect(diffCalendarDays('2026-11-29', '2026-11-30')).toBe(-1)
  })

  it('uses Monday-first weeks and Sunday weekday 0', () => {
    expect(weekday('2026-11-30')).toBe(1)
    expect(weekday('2026-12-06')).toBe(0)
    expect(startOfWeek('2026-11-30')).toBe('2026-11-30')
    expect(startOfWeek('2026-12-06')).toBe('2026-11-30')
    expect(startOfWeek('2026-12-02')).toBe('2026-11-30')
    expect(endOfWeek('2026-12-02')).toBe('2026-12-06')
    expect(startOfWeek('2026-12-06', 0)).toBe('2026-12-06')
  })

  it('builds inclusive ranges and compares keys', () => {
    expect(rangeDays('2026-11-30', '2026-12-02')).toEqual([
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
    ])
    expect(rangeDays('2026-11-30', '2026-11-30')).toEqual(['2026-11-30'])
    expect(() => rangeDays('2026-12-02', '2026-11-30')).toThrow(RangeError)
    expect(compareDateKeys('2026-11-30', '2026-12-01')).toBe(-1)
    expect(compareDateKeys('2026-11-30', '2026-11-30')).toBe(0)
    expect(compareDateKeys('2026-12-01', '2026-11-30')).toBe(1)
    expect(clampDateKey('2026-01-01', '2026-02-01', '2026-03-01')).toBe('2026-02-01')
  })

  it('formats Indonesian labels without UTC drift', () => {
    expect(formatDayMonthId('2026-11-30')).toBe('30 Nov')
    expect(formatDayMonthId('2027-05-16')).toBe('16 Mei')
    expect(formatWeekRangeId('2026-11-30', '2026-12-06')).toBe('30 Nov – 6 Des')
    expect(formatWeekRangeId('2026-12-28', '2027-01-03')).toBe('28 Des – 3 Jan')
    expect(formatLongDateId('2027-05-16')).toBe('16 Mei 2027')
  })
})

describe('today in a timezone', () => {
  const nearMidnightUtc = new Date('2026-11-30T16:59:00.000Z')
  const justAfterMidnightJakarta = new Date('2026-11-30T17:30:00.000Z')

  it('resolves Asia/Jakarta vs UTC around midnight', () => {
    expect(todayKeyInTimeZone('Asia/Jakarta', nearMidnightUtc)).toBe('2026-11-30')
    expect(todayKeyInTimeZone('UTC', nearMidnightUtc)).toBe('2026-11-30')
    expect(todayKeyInTimeZone('Asia/Jakarta', justAfterMidnightJakarta)).toBe('2026-12-01')
    expect(todayKeyInTimeZone('UTC', justAfterMidnightJakarta)).toBe('2026-11-30')
  })

  it('defaults to device time for todayKey', () => {
    expect(todayKey(new Date(2026, 10, 30, 12))).toBe('2026-11-30')
  })

  it('throws for an unknown timezone', () => {
    expect(() => todayKeyInTimeZone('Mars/Olympus', new Date())).toThrow()
  })
})

describe('date key edge cases', () => {
  it('compares keys and reports before-relations', () => {
    expect(isDateKeyBefore('2026-11-30', '2026-12-01')).toBe(true)
    expect(isDateKeyBefore('2026-12-01', '2026-11-30')).toBe(false)
    expect(isDateKeyBefore('2026-11-30', '2026-11-30')).toBe(false)
  })

  it('rejects invalid dates at the format boundary', () => {
    expect(() => formatDateKey(new Date('NaN'))).toThrow(RangeError)
    expect(() => parseDateKey('2026-02-30')).toThrow(RangeError)
    expect(() => formatDayMonthId('2026-13-01')).toThrow(RangeError)
    expect(() => formatLongDateId('2026-00-10')).toThrow(RangeError)
    expect(isValidDateKey('2026-02-30')).toBe(false)
  })

  it('validates addDays and diffCalendarDays inputs', () => {
    expect(() => addDays('2026-11-30', 0.5)).toThrow(RangeError)
    expect(() => diffCalendarDays('not-a-date', '2026-11-30')).toThrow(RangeError)
    expect(() => diffCalendarDays('2026-11-30', 'also-bad')).toThrow(RangeError)
    expect(() => startOfWeek('2026-11-30', 7)).toThrow(RangeError)
    expect(() => startOfWeek('2026-11-30', -1)).toThrow(RangeError)
    expect(() => startOfWeek('2026-11-30', 1.5)).toThrow(RangeError)
    expect(() => rangeDays('2026-12-02', '2026-11-30')).toThrow(RangeError)
  })

  it('clamps at both ends', () => {
    expect(clampDateKey('2026-11-30', '2026-12-01', '2026-12-10')).toBe('2026-12-01')
    expect(clampDateKey('2026-12-20', '2026-12-01', '2026-12-10')).toBe('2026-12-10')
    expect(clampDateKey('2026-12-05', '2026-12-01', '2026-12-10')).toBe('2026-12-05')
  })
})
