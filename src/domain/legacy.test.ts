import { describe, expect, it } from 'vitest'
import { parseLegacyState } from './legacy'
import { DEFAULT_MARATHON_START_DATE } from './marathon'
import { DEFAULT_HABIT_COLOR, DEFAULT_HABIT_ICON, DEFAULT_REMINDER } from './data/colors'

const NOW = new Date('2026-11-27T12:00:00')

function makeIdGenerator() {
  let counter = 0
  return () => `generated-${(counter += 1)}`
}

const UUID_A = '11111111-1111-1111-1111-111111111111'

/** Realistic `localStorage['levelup2027.v1']` payload from the MVP. */
function realisticMvpPayload() {
  return {
    habits: [
      {
        id: 'h_1700000000000_101',
        name: 'Minum air',
        timeOfDay: 'pagi',
        reminder: '07:00',
        color: 'blue',
        icon: '💧',
        days: [0, 1, 2, 3, 4, 5, 6],
        target: 8,
        unit: 'gelas',
        createdAt: '2026-11-02',
        notes: 'extra fields must be ignored',
      },
      {
        id: 'h_1700000000001_102',
        name: 'Lari pagi',
        timeOfDay: 'pagi',
        reminder: '05:30',
        color: 'emerald',
        icon: '🏃',
        days: [0, 2, 4],
        target: 1,
        unit: '',
        createdAt: '2026-11-02',
        isMarathonRun: true,
      },
      {
        id: 'h_1700000000002_103',
        name: 'Strength A',
        timeOfDay: 'malam',
        reminder: '17:30',
        color: 'amber',
        icon: '💪',
        days: [3],
        target: 1,
        unit: '',
        createdAt: '2026-11-04',
        isStrengthA: true,
      },
    ],
    logs: {
      '2026-11-26': {
        h_1700000000000_101: 'done',
        h_1700000000001_102: { status: 'done', count: 5 },
      },
      '2026-11-25': {
        h_1700000000000_101: 'skipped',
      },
    },
    journals: {
      '2026-11-26': { mood: '🔥', note: 'Hari produktif!', time: '21:04' },
    },
    // Derived values in the MVP state — must be ignored (XP is recomputed).
    xp: 320,
    level: 4,
    theme: 'light',
    soundEnabled: false,
    nickname: 'Budi',
    marathonStartDate: '2026-11-30',
    gateStatuses: { gate1: 'passed', gate4: 'passed' },
  }
}

describe('garbage and malformed payloads', () => {
  it('never throws on null/undefined/number/array/garbage/truncated JSON', () => {
    const inputs: unknown[] = [
      null,
      undefined,
      42,
      true,
      [1, 2, 3],
      {},
      'not json',
      '{"habits": [{"id": "h_1"', // truncated JSON
      '',
    ]

    for (const input of inputs) {
      const result = parseLegacyState(input, { now: NOW, generateId: makeIdGenerator() })
      expect(result.habits).toEqual([])
      expect(result.logs).toEqual([])
      expect(result.journals).toEqual([])
      expect(result.gates).toEqual([])
      expect(result.profile.id).toBe('profile')
    }
  })

  it('reports invalid JSON as a payload-level skip', () => {
    const result = parseLegacyState('{oops', { now: NOW })
    expect(result.skipped).toEqual([{ row: 'payload', reason: 'JSON tidak valid' }])
    expect(result.warnings.join(' ')).toContain('bukan JSON')
  })

  it('rejects non-object payloads with the default profile intact', () => {
    for (const input of [null, 42, [1, 2, 3], '"string"']) {
      const result = parseLegacyState(input, { now: NOW })
      expect(result.skipped.map((issue) => issue.reason)).toContain('Bukan objek')
      expect(result.profile.theme).toBe('dark')
    }
  })

  it('treats an empty object as an empty import with defaults', () => {
    const result = parseLegacyState({}, { now: NOW })
    expect(result.habits).toEqual([])
    expect(result.warnings).toEqual([])
    expect(result.profile.nickname).toBe('')
    expect(result.profile.theme).toBe('dark')
    expect(result.profile.soundEnabled).toBe(true)
    expect(result.profile.marathonStartDate).toBe(DEFAULT_MARATHON_START_DATE)
  })
})

describe('full realistic MVP payload', () => {
  it('maps habits, logs, journals, gates and profile in one pass', () => {
    const result = parseLegacyState(realisticMvpPayload(), {
      now: NOW,
      generateId: makeIdGenerator(),
    })

    // All 3 habits accepted; legacy `h_…` ids are replaced by generated ids.
    expect(result.habits).toHaveLength(3)
    expect(result.habits.map((h) => h.id)).toEqual(['generated-1', 'generated-2', 'generated-3'])
    expect(result.skipped).toEqual([])

    const air = result.habits.find((habit) => habit.name === 'Minum air')
    const run = result.habits.find((habit) => habit.name === 'Lari pagi')
    const strengthA = result.habits.find((habit) => habit.name === 'Strength A')
    expect(air).toBeDefined()
    expect(run).toBeDefined()
    expect(strengthA).toBeDefined()
    expect(air).toMatchObject({
      name: 'Minum air',
      timeOfDay: 'pagi',
      reminder: '07:00',
      color: 'blue',
      icon: '💧',
      days: [0, 1, 2, 3, 4, 5, 6],
      target: 8,
      unit: 'gelas',
      createdOn: '2026-11-02',
      kind: 'custom',
      archivedAt: null,
      deletedAt: null,
      userId: null,
    })
    // createdAt is an ISO datetime derived from the createdOn date key (the
    // exact wall time depends on the device timezone, so only check the shape).
    expect(air?.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/)
    expect(run?.kind).toBe('marathon_run')
    expect(strengthA?.kind).toBe('strength_a')

    // Bare string "done" -> count = target; object log keeps its count.
    expect(result.logs).toHaveLength(3)
    expect(result.logs[0]).toMatchObject({
      habitId: 'generated-1',
      logDate: '2026-11-26',
      status: 'done',
      count: 8,
    })
    expect(result.logs[1]).toMatchObject({
      habitId: 'generated-2',
      logDate: '2026-11-26',
      status: 'done',
      count: 5,
    })
    expect(result.logs[2]).toMatchObject({
      habitId: 'generated-1',
      logDate: '2026-11-25',
      status: 'skipped',
      count: 0,
    })

    // Journal maps mood + note; the MVP-only `time` field is dropped.
    expect(result.journals).toEqual([
      expect.objectContaining({
        entryDate: '2026-11-26',
        mood: '🔥',
        note: 'Hari produktif!',
      }),
    ])

    // Unknown gate ids (gate4) are dropped; valid ones survive in gate order.
    expect(result.gates.map((gate) => [gate.gateId, gate.status])).toEqual([['gate1', 'passed']])

    expect(result.profile).toMatchObject({
      nickname: 'Budi',
      theme: 'light',
      soundEnabled: false,
      marathonStartDate: '2026-11-30',
    })
  })
})

describe('legacy log shapes (D-28)', () => {
  const baseHabit = {
    id: UUID_A,
    name: 'Habit',
    days: [0, 1, 2, 3, 4, 5, 6],
    target: 5,
    createdOn: '2026-11-01',
  }

  function parseLog(entry: unknown) {
    const result = parseLegacyState(
      {
        habits: [baseHabit],
        logs: { '2026-11-26': { [UUID_A]: entry } },
      },
      { now: NOW, generateId: makeIdGenerator() },
    )
    return result.logs.find((log) => log.logDate === '2026-11-26')
  }

  it('maps bare-string done logs to {status, count: target}', () => {
    expect(parseLog('done')).toMatchObject({ status: 'done', count: 5 })
  })

  it('maps bare-string skipped/missed logs to count 0', () => {
    expect(parseLog('skipped')).toMatchObject({ status: 'skipped', count: 0 })
    expect(parseLog('missed')).toMatchObject({ status: 'missed', count: 0 })
  })

  it('keeps the count of object logs and clamps it into 0..100000', () => {
    expect(parseLog({ status: 'done', count: 3 })).toMatchObject({ count: 3 })
    expect(parseLog({ status: 'done', count: 500_000 })).toMatchObject({ count: 100_000 })
    expect(parseLog({ status: 'done', count: -7 })).toMatchObject({ count: 0 })
    expect(parseLog({ status: 'done' })).toMatchObject({ status: 'done', count: 0 })
    expect(parseLog({ status: 'skipped', count: 2 })).toMatchObject({ count: 0 })
  })

  it('skips logs with an unknown status', () => {
    const result = parseLegacyState(
      { habits: [baseHabit], logs: { '2026-11-26': { [UUID_A]: 'finished' } } },
      { now: NOW },
    )
    expect(result.logs).toEqual([])
    expect(result.skipped[0]?.reason).toBe('Status log tidak valid')
  })

  it('skips logs for habits that were not imported', () => {
    const result = parseLegacyState(
      { habits: [], logs: { '2026-11-26': { h_missing: 'done' } } },
      { now: NOW },
    )
    expect(result.logs).toEqual([])
    expect(result.skipped[0]?.reason).toBe('Habit tidak ditemukan')
    expect(result.warnings.join(' ')).toContain('Tidak ada log')
  })

  it('skips invalid log dates and malformed buckets', () => {
    const result = parseLegacyState(
      {
        habits: [baseHabit],
        logs: { '26-11-2026': { [UUID_A]: 'done' }, '2026-11-26': 'done' },
      },
      { now: NOW },
    )
    expect(result.logs).toEqual([])
    expect(result.skipped.map((issue) => issue.reason)).toEqual([
      'Tanggal log tidak valid',
      'Bucket log tidak valid',
    ])
  })
})

describe('kind mapping from MVP flags (D-28)', () => {
  function parseKind(habit: Record<string, unknown>) {
    return parseLegacyState(
      { habits: [{ createdOn: '2026-11-01', days: [1], name: 'H', ...habit }] },
      { now: NOW },
    ).habits[0]?.kind
  }

  it('maps isStrengthB alone to strength_b', () => {
    expect(parseKind({ isStrengthB: true })).toBe('strength_b')
  })

  it('uses marathon_run > strength_a > strength_b precedence and warns', () => {
    const result = parseLegacyState(
      {
        habits: [
          { createdOn: '2026-11-01', days: [1], name: 'A', isStrengthA: true, isStrengthB: true },
          {
            createdOn: '2026-11-01',
            days: [1],
            name: 'B',
            isMarathonRun: true,
            isStrengthA: true,
            isStrengthB: true,
          },
        ],
      },
      { now: NOW },
    )
    expect(result.habits.map((habit) => habit.kind)).toEqual(['strength_a', 'marathon_run'])
    expect(result.warnings.filter((w) => w.includes('beberapa flag'))).toHaveLength(2)
  })

  it('maps habits with no flags to custom', () => {
    expect(parseKind({})).toBe('custom')
  })

  it('keeps an explicit valid kind when no flags are set', () => {
    expect(parseKind({ kind: 'marathon_run' })).toBe('marathon_run')
    expect(parseKind({ kind: 'not-a-kind' })).toBe('custom')
  })
})

describe('habit field validation', () => {
  it('rejects habits with a missing or empty name', () => {
    const result = parseLegacyState(
      {
        habits: [
          { createdOn: '2026-11-01', days: [1] },
          { createdOn: '2026-11-01', days: [1], name: '   ' },
        ],
      },
      { now: NOW },
    )
    expect(result.habits).toEqual([])
    expect(result.skipped.map((issue) => issue.reason)).toEqual(['Nama kosong', 'Nama kosong'])
    expect(result.warnings.join(' ')).toContain('Semua habit ditolak')
  })

  it('rejects habits with missing or invalid schedule days', () => {
    const badDays: unknown[] = [undefined, [], [7], [-1], [1, 'monday'], 'everyday']
    const result = parseLegacyState(
      { habits: badDays.map((days) => ({ name: 'H', createdOn: '2026-11-01', days })) },
      { now: NOW },
    )
    expect(result.habits).toEqual([])
    expect(result.skipped).toHaveLength(badDays.length)
    expect(new Set(result.skipped.map((issue) => issue.reason))).toEqual(
      new Set(['Hari jadwal tidak valid']),
    )
  })

  it('sorts and deduplicates valid days', () => {
    const result = parseLegacyState(
      { habits: [{ name: 'H', createdOn: '2026-11-01', days: [3, 1, 3] }] },
      { now: NOW },
    )
    expect(result.habits[0]?.days).toEqual([1, 3])
  })

  it('rejects habits with a missing or invalid creation date', () => {
    const result = parseLegacyState(
      {
        habits: [
          { name: 'No date', days: [1] },
          { name: 'Bad date', days: [1], createdOn: '2026-13-40' },
          { name: 'Not a string', days: [1], createdOn: 123 },
        ],
      },
      { now: NOW },
    )
    expect(result.habits).toEqual([])
    expect(new Set(result.skipped.map((issue) => issue.reason))).toEqual(
      new Set(['Tanggal dibuat tidak valid']),
    )
  })

  it('accepts the MVP `createdAt` field as a fallback for createdOn', () => {
    const result = parseLegacyState(
      { habits: [{ name: 'Legacy', days: [1], createdAt: '2026-11-01' }] },
      { now: NOW },
    )
    expect(result.habits).toHaveLength(1)
    expect(result.habits[0]?.createdOn).toBe('2026-11-01')
  })

  it('prefers createdOn over createdAt when both exist', () => {
    const result = parseLegacyState(
      {
        habits: [
          {
            name: 'Both',
            days: [1],
            createdOn: '2026-11-01',
            createdAt: '2026-10-01',
          },
        ],
      },
      { now: NOW },
    )
    expect(result.habits[0]?.createdOn).toBe('2026-11-01')
  })

  it('skips a duplicate legacy id and keeps the first habit', () => {
    const habit = { id: UUID_A, name: 'First', days: [1], createdOn: '2026-11-01' }
    const result = parseLegacyState(
      {
        habits: [habit, { ...habit, name: 'Second' }],
        logs: { '2026-11-02': { [UUID_A]: 'done' } },
      },
      { now: NOW, generateId: makeIdGenerator() },
    )
    expect(result.habits).toHaveLength(1)
    expect(result.habits[0]?.name).toBe('First')
    expect(result.skipped[0]).toMatchObject({
      row: 'habits[1]',
      reason: `Id duplikat: ${UUID_A}`,
    })
    // The surviving log maps to the first (kept) habit.
    expect(result.logs).toHaveLength(1)
    expect(result.logs[0]?.habitId).toBe(UUID_A)
  })

  it('replaces non-UUID legacy ids with generated ids but still maps logs', () => {
    const result = parseLegacyState(
      {
        habits: [{ id: 'h_123', name: 'Legacy id', days: [1], createdOn: '2026-11-01' }],
        logs: { '2026-11-02': { h_123: 'done' } },
      },
      { now: NOW, generateId: makeIdGenerator() },
    )
    expect(result.habits[0]?.id).toBe('generated-1')
    expect(result.logs[0]?.habitId).toBe('generated-1')
  })

  it('falls back to defaults for invalid optional fields and warns', () => {
    const result = parseLegacyState(
      {
        habits: [
          {
            name: 'Defaults',
            days: [2],
            createdOn: '2026-11-01',
            timeOfDay: 'dini hari',
            reminder: '7am',
            color: 'crimson',
            icon: '',
            target: 0,
          },
        ],
      },
      { now: NOW },
    )
    expect(result.habits[0]).toMatchObject({
      timeOfDay: 'pagi',
      reminder: DEFAULT_REMINDER,
      color: DEFAULT_HABIT_COLOR,
      icon: DEFAULT_HABIT_ICON,
      target: 1,
      unit: '',
    })
    expect(result.warnings.some((w) => w.includes('kelompok waktu'))).toBe(true)
    expect(result.warnings.some((w) => w.includes('waktu pengingat'))).toBe(true)
  })

  it('clamps target and truncates long strings', () => {
    const result = parseLegacyState(
      {
        habits: [
          {
            name: 'x'.repeat(100),
            days: [2],
            createdOn: '2026-11-01',
            target: 250,
            unit: 'y'.repeat(50),
            icon: '🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥', // 10 emoji = 20 UTF-16 units
            nickname: 'irrelevant',
          },
        ],
      },
      { now: NOW },
    )
    const habit = result.habits[0]
    expect(habit?.name).toHaveLength(80)
    expect(habit?.target).toBe(100)
    expect(habit?.unit).toHaveLength(20)
    expect(habit?.icon.length).toBeLessThanOrEqual(16)
  })

  it('handles a non-array habits field without throwing', () => {
    const result = parseLegacyState({ habits: { id: UUID_A } }, { now: NOW })
    expect(result.habits).toEqual([])
  })

  it('treats non-object habit rows as skipped', () => {
    const result = parseLegacyState({ habits: ['done', null, 42] }, { now: NOW })
    expect(result.habits).toEqual([])
    expect(result.skipped.map((issue) => issue.row)).toEqual([
      'habits[0]',
      'habits[1]',
      'habits[2]',
    ])
  })
})

describe('journals', () => {
  it('maps a bare string note with the default mood', () => {
    const result = parseLegacyState({ journals: { '2026-11-26': 'Catatan singkat' } }, { now: NOW })
    expect(result.journals[0]).toMatchObject({
      entryDate: '2026-11-26',
      mood: '🔥',
      note: 'Catatan singkat',
    })
  })

  it('skips journals with an empty note or invalid date', () => {
    const result = parseLegacyState(
      {
        journals: {
          '2026-11-26': { mood: '🔥', note: '   ' },
          'not-a-date': { mood: '🔥', note: 'Halo' },
          '2026-11-25': 42,
        },
      },
      { now: NOW },
    )
    expect(result.journals).toEqual([])
    // Skips are reported in payload insertion order.
    expect(result.skipped.map((issue) => issue.reason)).toEqual([
      'Catatan kosong',
      'Tanggal jurnal tidak valid',
      'Catatan kosong',
    ])
  })

  it('ignores a non-object journals field', () => {
    const result = parseLegacyState({ journals: ['nope'] }, { now: NOW })
    expect(result.journals).toEqual([])
  })
})

describe('gate statuses', () => {
  it('maps all three known gates in order', () => {
    const result = parseLegacyState(
      { gateStatuses: { gate1: 'passed', gate2: 'repeat', gate3: 'downgrade' } },
      { now: NOW },
    )
    expect(result.gates.map((gate) => [gate.gateId, gate.status])).toEqual([
      ['gate1', 'passed'],
      ['gate2', 'repeat'],
      ['gate3', 'downgrade'],
    ])
  })

  it('ignores unknown gate ids and invalid statuses', () => {
    const result = parseLegacyState(
      {
        gateStatuses: {
          gate1: 'crushed it',
          gate2: 'passed',
          gate9: 'passed',
        },
      },
      { now: NOW },
    )
    expect(result.gates).toEqual([expect.objectContaining({ gateId: 'gate2', status: 'passed' })])
  })

  it('ignores a non-object gateStatuses field', () => {
    const result = parseLegacyState({ gateStatuses: ['passed'] }, { now: NOW })
    expect(result.gates).toEqual([])
  })
})

describe('profile defaults and options', () => {
  it('applies MVP defaults for missing profile fields', () => {
    const result = parseLegacyState({ habits: [] }, { now: NOW })
    expect(result.profile).toMatchObject({
      id: 'profile',
      nickname: '',
      timezone: 'Asia/Jakarta',
      theme: 'dark',
      soundEnabled: true,
      marathonStartDate: DEFAULT_MARATHON_START_DATE,
      deletedAt: null,
      userId: null,
    })
    expect(result.profile.createdAt).toBe(NOW.toISOString())
    expect(result.profile.updatedAt).toBe(NOW.toISOString())
  })

  it('falls back to defaults for invalid profile values', () => {
    const result = parseLegacyState(
      {
        theme: 'sepia',
        soundEnabled: 'yes',
        nickname: 42,
        marathonStartDate: '2026-02-30', // not a real calendar date
      },
      { now: NOW },
    )
    expect(result.profile.theme).toBe('dark')
    expect(result.profile.soundEnabled).toBe(true)
    expect(result.profile.nickname).toBe('')
    expect(result.profile.marathonStartDate).toBe(DEFAULT_MARATHON_START_DATE)
  })

  it('respects valid profile values and truncates the nickname', () => {
    const result = parseLegacyState(
      {
        theme: 'light',
        soundEnabled: false,
        nickname: 'z'.repeat(40),
        marathonStartDate: '2027-01-04',
      },
      { now: NOW },
    )
    expect(result.profile.theme).toBe('light')
    expect(result.profile.soundEnabled).toBe(false)
    expect(result.profile.nickname).toHaveLength(25)
    expect(result.profile.marathonStartDate).toBe('2027-01-04')
  })

  it('honors custom parse options', () => {
    const result = parseLegacyState(
      {},
      { now: NOW, timezone: 'Europe/Paris', generateId: () => 'fixed-id' },
    )
    expect(result.profile.timezone).toBe('Europe/Paris')
    expect(result.profile.createdAt).toBe(NOW.toISOString())
    // generateId is only exercised when ids are needed; force it via a log.
    const withLog = parseLegacyState(
      {
        habits: [{ id: 'h_1', name: 'H', days: [1], createdOn: '2026-11-01' }],
        logs: { '2026-11-02': { h_1: 'done' } },
      },
      { now: NOW, generateId: () => 'fixed-id' },
    )
    expect(withLog.habits[0]?.id).toBe('fixed-id')
    expect(withLog.logs[0]?.id).toBe('fixed-id')
  })
})
