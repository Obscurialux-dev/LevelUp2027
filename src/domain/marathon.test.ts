import { describe, expect, it } from 'vitest'
import { diffCalendarDays } from '@/lib/date'
import {
  DEFAULT_MARATHON_START_DATE,
  MARATHON_PLAN_24W,
  MARATHON_TOTAL_WEEKS,
  clampWeek,
  getComputedMarathonWeek,
  getGateById,
  getGateForWeek,
  getLongRunSession,
  getMarathonProgress,
  getMarathonRunHabitInput,
  getMarathonRunHabitTitle,
  getPlanPhases,
  getPlanWeek,
  getRaceDate,
  getRaceDateLabel,
  getRunDaysForWeek,
  getWeekDateLabel,
  getWeekDateRange,
} from './marathon'

const DEFAULT_START = DEFAULT_MARATHON_START_DATE // 2026-11-30, a Monday
const CUSTOM_START = '2027-01-04' // also a Monday

describe('plan data invariants', () => {
  it('has exactly 24 weeks numbered 1..24 in order', () => {
    expect(MARATHON_TOTAL_WEEKS).toBe(24)
    expect(MARATHON_PLAN_24W).toHaveLength(24)
    expect(MARATHON_PLAN_24W.map((week) => week.week)).toEqual(
      Array.from({ length: 24 }, (_, index) => index + 1),
    )
  })

  it('gives every week a totalKm, a note and a Sunday long session', () => {
    for (const week of MARATHON_PLAN_24W) {
      expect(week.totalKm).toBeTruthy()
      expect(week.note).toBeTruthy()
      expect(week.phase).toMatch(/^Fase \d+ • /)
      expect(week.sessions.find((session) => session.day === 'Minggu')).toBeDefined()
    }
  })

  it('places Strength A on Wednesday and Strength B on Friday (except race week)', () => {
    for (const week of MARATHON_PLAN_24W) {
      const wednesday = week.sessions.find((session) => session.day === 'Rabu')
      const friday = week.sessions.find((session) => session.day === 'Jumat')
      if (week.week === MARATHON_TOTAL_WEEKS) {
        // Taper: no strength in race week.
        expect(wednesday?.label).not.toMatch(/Strength/)
        expect(friday?.label).not.toMatch(/Strength/)
      } else {
        expect(wednesday?.label).toMatch(/Strength A/)
        expect(friday?.label).toMatch(/Strength B/)
      }
    }
  })
})

describe('getWeekDateRange / getWeekDateLabel', () => {
  it('computes week 1 as 30 Nov – 6 Des for the default start', () => {
    expect(getWeekDateRange(DEFAULT_START, 1)).toEqual({
      start: '2026-11-30',
      end: '2026-12-06',
    })
    expect(getWeekDateLabel(DEFAULT_START, 1)).toBe('30 Nov – 6 Des')
  })

  it('computes week 24 to end on 16 Mei 2027', () => {
    expect(getWeekDateRange(DEFAULT_START, 24)).toEqual({
      start: '2027-05-10',
      end: '2027-05-16',
    })
    expect(getWeekDateLabel(DEFAULT_START, 24)).toBe('10 Mei – 16 Mei')
  })

  it('crosses the year boundary at week 5: 28 Des – 3 Jan', () => {
    expect(getWeekDateRange(DEFAULT_START, 5)).toEqual({
      start: '2026-12-28',
      end: '2027-01-03',
    })
    expect(getWeekDateLabel(DEFAULT_START, 5)).toBe('28 Des – 3 Jan')
  })

  it('shifts every range for a custom start date', () => {
    expect(getWeekDateRange(CUSTOM_START, 1)).toEqual({
      start: '2027-01-04',
      end: '2027-01-10',
    })
    expect(getWeekDateRange(CUSTOM_START, 24)).toEqual({
      start: '2027-06-14',
      end: '2027-06-20',
    })
    expect(getWeekDateLabel(CUSTOM_START, 2)).toBe('11 Jan – 17 Jan')
  })

  it('spans exactly 7 days and stays contiguous for all 24 weeks', () => {
    for (const start of [DEFAULT_START, CUSTOM_START]) {
      let previousEnd: string | null = null
      for (let week = 1; week <= MARATHON_TOTAL_WEEKS; week += 1) {
        const { start: rangeStart, end: rangeEnd } = getWeekDateRange(start, week)
        expect(diffCalendarDays(rangeEnd, rangeStart)).toBe(6) // 7 inclusive days
        if (previousEnd !== null) {
          expect(diffCalendarDays(rangeStart, previousEnd)).toBe(1)
        }
        previousEnd = rangeEnd
      }
    }
  })

  it('throws for an invalid week or start date', () => {
    for (const week of [0, 25, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => getWeekDateRange(DEFAULT_START, week)).toThrow(RangeError)
    }
    expect(() => getWeekDateRange('2026-02-30', 1)).toThrow(RangeError)
    expect(() => getWeekDateRange('not-a-date', 1)).toThrow(RangeError)
  })
})

describe('race date', () => {
  it('is day 168: 16 Mei 2027 for the default start', () => {
    expect(getRaceDate(DEFAULT_START)).toBe('2027-05-16')
    expect(getRaceDateLabel(DEFAULT_START)).toBe('16 Mei 2027')
  })

  it('moves with a custom start date', () => {
    expect(getRaceDate(CUSTOM_START)).toBe('2027-06-20')
    expect(getRaceDateLabel(CUSTOM_START)).toBe('20 Jun 2027')
  })
})

describe('getMarathonProgress / getComputedMarathonWeek', () => {
  it('is upcoming before the plan starts, clamped to a renderable week 1', () => {
    expect(getMarathonProgress('2026-11-29')).toEqual({
      status: 'upcoming',
      week: 1,
      daysSinceStart: -1,
      raceDate: '2027-05-16',
    })
    expect(getMarathonProgress('2026-01-01')?.week).toBe(1)
  })

  it('is active during the plan with week boundaries on Mondays', () => {
    expect(getMarathonProgress('2026-11-30')).toMatchObject({ status: 'active', week: 1 })
    expect(getMarathonProgress('2026-12-06')).toMatchObject({ status: 'active', week: 1 })
    expect(getMarathonProgress('2026-12-07')).toMatchObject({ status: 'active', week: 2 })
    expect(getMarathonProgress('2027-02-01')).toMatchObject({ status: 'active', week: 10 })
    expect(getMarathonProgress('2027-05-16')).toMatchObject({ status: 'active', week: 24 })
  })

  it('is finished after race day and keeps the week clamped at 24', () => {
    expect(getMarathonProgress('2027-05-17')).toEqual({
      status: 'finished',
      week: 24,
      daysSinceStart: 168,
      raceDate: '2027-05-16',
    })
    expect(getMarathonProgress('2028-01-01')).toMatchObject({ status: 'finished', week: 24 })
  })

  it('follows a custom start date', () => {
    expect(getMarathonProgress('2027-01-03', CUSTOM_START)).toMatchObject({
      status: 'upcoming',
      week: 1,
    })
    expect(getMarathonProgress('2027-01-04', CUSTOM_START)).toMatchObject({
      status: 'active',
      week: 1,
    })
    expect(getMarathonProgress('2027-01-11', CUSTOM_START)).toMatchObject({
      status: 'active',
      week: 2,
    })
    expect(getMarathonProgress('2027-06-21', CUSTOM_START)).toMatchObject({
      status: 'finished',
      week: 24,
    })
  })

  it('always returns a safe 1..24 week from getComputedMarathonWeek', () => {
    expect(getComputedMarathonWeek('2026-11-30')).toBe(1)
    expect(getComputedMarathonWeek('2026-12-07')).toBe(2)
    expect(getComputedMarathonWeek('2028-06-01')).toBe(24)
  })

  it('throws for invalid date keys', () => {
    expect(() => getMarathonProgress('2026-13-01')).toThrow(RangeError)
    expect(() => getMarathonProgress('2026-11-30', '2026-02-30')).toThrow(RangeError)
  })
})

describe('clampWeek and getPlanWeek', () => {
  it('clamps any input into 1..24', () => {
    expect(clampWeek(1)).toBe(1)
    expect(clampWeek(24)).toBe(24)
    expect(clampWeek(0)).toBe(1)
    expect(clampWeek(-7)).toBe(1)
    expect(clampWeek(25)).toBe(24)
    expect(clampWeek(99)).toBe(24)
    expect(clampWeek(12.9)).toBe(12)
    expect(clampWeek(Number.NaN)).toBe(1)
    expect(clampWeek(Number.POSITIVE_INFINITY)).toBe(1)
  })

  it('returns the matching plan week', () => {
    expect(getPlanWeek(1).phase).toBe('Fase 1 • Fondasi')
    expect(getPlanWeek(9).phase).toBe('Fase 2 • Basis')
    expect(getPlanWeek(17).phase).toBe('Fase 3 • Maraton')
    expect(getPlanWeek(23).phase).toBe('Fase 4 • Taper')
    expect(getPlanWeek(24).phase).toBe('Fase 4 • Race Week')
  })

  it('throws for a week outside 1..24', () => {
    for (const week of [0, 25, 2.5]) {
      expect(() => getPlanWeek(week)).toThrow(RangeError)
    }
  })
})

describe('getPlanPhases', () => {
  it('groups the 24 weeks into the 4 MVP phases', () => {
    const phases = getPlanPhases()
    expect(phases).toHaveLength(4)
    expect(phases.map((phase) => [phase.startWeek, phase.endWeek])).toEqual([
      [1, 8],
      [9, 16],
      [17, 22],
      [23, 24],
    ])
    expect(phases.map((phase) => phase.phase)).toEqual([
      'Fondasi',
      'Basis',
      'Maraton',
      'Taper / Race Week',
    ])
  })

  it('derives titles from the plan (no hardcoded slices) and keeps weeks contiguous', () => {
    const phases = getPlanPhases()
    for (const phase of phases) {
      expect(phase.title).toBe(phase.phase)
      expect(phase.weeks).toHaveLength(phase.endWeek - phase.startWeek + 1)
      expect(phase.weeks[0]?.week).toBe(phase.startWeek)
      expect(phase.weeks.at(-1)?.week).toBe(phase.endWeek)
    }
    expect(phases.flatMap((phase) => phase.weeks.map((week) => week.week))).toEqual(
      Array.from({ length: 24 }, (_, index) => index + 1),
    )
  })
})

describe('run days', () => {
  it('are Tue/Thu/Sun (2,4,0) through week 8', () => {
    for (let week = 1; week <= 8; week += 1) {
      expect(getRunDaysForWeek(week)).toEqual([2, 4, 0])
    }
  })

  it('add Saturday (2,4,6,0) from week 9 onwards', () => {
    for (let week = 9; week <= 24; week += 1) {
      expect(getRunDaysForWeek(week)).toEqual([2, 4, 6, 0])
    }
  })

  it('throws for a week outside 1..24', () => {
    expect(() => getRunDaysForWeek(0)).toThrow(RangeError)
    expect(() => getRunDaysForWeek(25)).toThrow(RangeError)
  })
})

describe('long run and tracker habit input', () => {
  it('returns the Sunday session as the long run', () => {
    const sunday = getPlanWeek(1).sessions.find((session) => session.day === 'Minggu')
    expect(getLongRunSession(1)).toEqual(sunday)
    expect(getLongRunSession(1)?.label).toMatch(/^Long Run: /)
  })

  it('builds the MVP tracker title from the long-run label', () => {
    expect(getMarathonRunHabitTitle(1)).toBe("Lari Plan Mgg 1 (9 × (1' lari + 2' jalan))")
    expect(getMarathonRunHabitTitle(24)).toContain('RACE DAY')
  })

  it('builds a canonical marathon_run habit with the right schedule', () => {
    expect(getMarathonRunHabitInput(3, '2026-11-30')).toEqual({
      name: getMarathonRunHabitTitle(3),
      timeOfDay: 'pagi',
      reminder: '06:00',
      color: 'emerald',
      icon: '🏃',
      days: [2, 4, 0],
      target: 1,
      unit: 'sesi',
      createdOn: '2026-11-30',
      kind: 'marathon_run',
    })
    expect(getMarathonRunHabitInput(12, '2026-11-30').days).toEqual([2, 4, 6, 0])
  })
})

describe('graduation gates', () => {
  it('has exactly three gates at weeks 8, 16 and 21', () => {
    expect(getGateForWeek(8)).toMatchObject({ id: 'gate1', week: 8 })
    expect(getGateForWeek(16)).toMatchObject({ id: 'gate2', week: 16 })
    expect(getGateForWeek(21)).toMatchObject({ id: 'gate3', week: 21 })
    expect(getGateForWeek(7)).toBeNull()
    expect(getGateForWeek(24)).toBeNull()
  })

  it('looks gates up by id and keeps requirement + fallback text', () => {
    expect(getGateById('gate1')?.requirement).toContain('30 menit nonstop')
    expect(getGateById('gate2')?.fallback).toContain('Half Marathon')
    expect(getGateById('gate9')).toBeNull()
  })

  it('matches the ported MVP gate copy', () => {
    expect(getGateById('gate1')).toMatchObject({
      title: 'Gerbang 1 (Minggu 8)',
      fallback: 'Jika belum lulus: Ulangi Minggu 7–8 sebelum masuk Fase 2.',
    })
    expect(getGateById('gate3')).toMatchObject({
      title: 'Gerbang 3 (Minggu 21)',
      requirement: 'Long run ≥ 28–30 km tanpa nyeri berat',
    })
  })
})
