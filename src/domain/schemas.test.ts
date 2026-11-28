import { describe, expect, it } from 'vitest'
import { type z } from 'zod'
import {
  BACKUP_APP_ID,
  BACKUP_VERSION,
  backupFileSchema,
  gateResultSchema,
  habitLogSchema,
  habitSchema,
  journalEntrySchema,
  legacyStateSchema,
  profileSettingsSchema,
} from './schemas'
import {
  GATE_IDS,
  GATE_STATUSES,
  HABIT_COLORS,
  HABIT_KINDS,
  HABIT_TIME_OF_DAY,
  LOG_STATUSES,
} from './schemas'
import type {
  BackupFile,
  GateResult,
  Habit,
  HabitLog,
  JournalEntry,
  ProfileSettings,
} from './schemas'

const NOW = '2026-11-27T12:00:00.000Z'
const OFFSET_ISO = '2026-11-27T19:00:00+07:00'
const ZONELESS_ISO = '2026-11-27T19:00:00'

// --- typed, fully valid records (the type system keeps these complete) ------

const VALID_HABIT: Habit = {
  id: '0f3b9d8e-6c1a-4b2e-9d4f-1a2b3c4d5e6f',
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
  templateId: null,
  archivedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
  userId: null,
}

const VALID_LOG: HabitLog = {
  id: '7d2a5c10-93ef-4e6b-8b71-c0ffee123456',
  habitId: VALID_HABIT.id,
  logDate: '2026-11-26',
  status: 'done',
  count: 5,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
  userId: null,
}

const VALID_JOURNAL: JournalEntry = {
  id: '2b9e4f7a-1c3d-4a5b-9e8f-0123456789ab',
  entryDate: '2026-11-26',
  mood: '🔥',
  note: 'Hari produktif!',
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
  userId: null,
}

const VALID_PROFILE: ProfileSettings = {
  id: 'profile',
  nickname: 'Budi',
  timezone: 'Asia/Jakarta',
  theme: 'dark',
  soundEnabled: true,
  marathonStartDate: '2026-11-30',
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
  userId: null,
}

const VALID_GATE: GateResult = {
  id: 'a4c8e2f0-5b6d-4c7e-8f90-abcdef123456',
  gateId: 'gate1',
  status: 'passed',
  note: null,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
  userId: null,
}

const VALID_BACKUP: BackupFile = {
  app: BACKUP_APP_ID,
  version: BACKUP_VERSION,
  exportedAt: NOW,
  data: {
    habits: [VALID_HABIT],
    logs: [VALID_LOG],
    journals: [VALID_JOURNAL],
    settings: VALID_PROFILE,
    gates: [VALID_GATE],
  },
}

// --- helpers ---------------------------------------------------------------

type Overrides = Record<string, unknown>

/** Returns a builder that overlays untyped field overrides on a valid record. */
function builder<T extends object>(base: T) {
  return (overrides: Overrides = {}): Overrides => ({ ...base, ...overrides })
}

const makeHabit = builder(VALID_HABIT)
const makeLog = builder(VALID_LOG)
const makeJournal = builder(VALID_JOURNAL)
const makeProfile = builder(VALID_PROFILE)
const makeGate = builder(VALID_GATE)
const makeBackup = builder(VALID_BACKUP)

/**
 * Dot-joined paths of every validation issue; `<root>` when the value itself
 * is the wrong type. An empty array means the input is valid.
 */
function issuePaths(schema: z.ZodType, input: unknown): string[] {
  const result = schema.safeParse(input)
  if (result.success) return []
  return result.error.issues.map((issue) =>
    issue.path.length === 0 ? '<root>' : issue.path.map(String).join('.'),
  )
}

function expectValid(schema: z.ZodType, input: unknown) {
  expect(issuePaths(schema, input)).toEqual([])
}

/** The input must be rejected, and at least one issue must point at `path`. */
function expectInvalidAt(schema: z.ZodType, input: unknown, path: string) {
  expect(issuePaths(schema, input)).toContain(path)
}

type Rejection = readonly [label: string, overrides: Overrides, path: string]

describe('exported enums and constants', () => {
  it('lists the exact values from AGENTS.md', () => {
    expect(HABIT_TIME_OF_DAY).toEqual(['pagi', 'siang', 'malam'])
    expect(HABIT_COLORS).toEqual(['indigo', 'emerald', 'amber', 'rose', 'purple', 'blue'])
    expect(HABIT_KINDS).toEqual(['custom', 'marathon_run', 'strength_a', 'strength_b'])
    expect(LOG_STATUSES).toEqual(['done', 'skipped', 'missed', 'none'])
    expect(GATE_IDS).toEqual(['gate1', 'gate2', 'gate3'])
    expect(GATE_STATUSES).toEqual(['passed', 'repeat', 'downgrade'])
    expect(BACKUP_APP_ID).toBe('levelup-2027')
    expect(BACKUP_VERSION).toBe(1)
  })
})

describe('habitSchema', () => {
  it('accepts a complete valid habit unchanged', () => {
    expect(habitSchema.parse(VALID_HABIT)).toEqual(VALID_HABIT)
  })

  it('accepts every kind, color and time of day', () => {
    for (const kind of HABIT_KINDS) {
      for (const color of HABIT_COLORS) {
        for (const timeOfDay of HABIT_TIME_OF_DAY) {
          expectValid(habitSchema, makeHabit({ kind, color, timeOfDay }))
        }
      }
    }
  })

  it('accepts the inclusive limits of every bounded field', () => {
    expectValid(
      habitSchema,
      makeHabit({
        id: 'x'.repeat(128),
        name: 'n'.repeat(80),
        icon: 'i'.repeat(16),
        days: [3],
        target: 1,
        unit: 'u'.repeat(20),
        templateId: 't'.repeat(64),
        archivedAt: NOW,
        deletedAt: NOW,
        userId: 'user-123',
      }),
    )
    expectValid(habitSchema, makeHabit({ target: 100, unit: '' }))
    expectValid(habitSchema, makeHabit({ reminder: '00:00' }))
    expectValid(habitSchema, makeHabit({ reminder: '23:59' }))
    expectValid(habitSchema, makeHabit({ createdOn: '2024-02-29' }))
  })

  it('trims the name and strips unknown keys', () => {
    const parsed = habitSchema.parse(makeHabit({ name: '  Minum air  ', surprise: true }))
    expect(parsed.name).toBe('Minum air')
    expect(parsed).not.toHaveProperty('surprise')
  })

  it('only bounds the length of ids; UUID shape is not enforced', () => {
    expectValid(habitSchema, makeHabit({ id: 'h_1700000000000_101' }))
  })

  it.each([
    ['null', null],
    ['undefined', undefined],
    ['a number', 42],
    ['a string', 'habit'],
    ['an array', []],
  ] as const)('rejects %s instead of an object', (_label, input) => {
    expectInvalidAt(habitSchema, input, '<root>')
  })

  const rejections: readonly Rejection[] = [
    // id
    ['a missing id', { id: undefined }, 'id'],
    ['an empty id', { id: '' }, 'id'],
    ['a non-string id', { id: 42 }, 'id'],
    ['an id longer than 128 characters', { id: 'x'.repeat(129) }, 'id'],
    // name
    ['a missing name', { name: undefined }, 'name'],
    ['an empty name', { name: '' }, 'name'],
    ['a whitespace-only name', { name: '   ' }, 'name'],
    ['a name longer than 80 characters', { name: 'n'.repeat(81) }, 'name'],
    ['a non-string name', { name: ['Minum air'] }, 'name'],
    // timeOfDay
    ['a time of day outside pagi|siang|malam', { timeOfDay: 'sore' }, 'timeOfDay'],
    ['a capitalized time of day', { timeOfDay: 'Pagi' }, 'timeOfDay'],
    ['a missing time of day', { timeOfDay: undefined }, 'timeOfDay'],
    // reminder
    ['a reminder without a leading zero', { reminder: '7:00' }, 'reminder'],
    ['a reminder at hour 24', { reminder: '24:00' }, 'reminder'],
    ['a reminder at minute 60', { reminder: '07:60' }, 'reminder'],
    ['an empty reminder', { reminder: '' }, 'reminder'],
    // color / icon
    ['a color outside the palette', { color: 'crimson' }, 'color'],
    ['an empty icon', { icon: '' }, 'icon'],
    ['an icon longer than 16 characters', { icon: 'i'.repeat(17) }, 'icon'],
    // days
    ['an empty schedule', { days: [] }, 'days'],
    ['weekday 7', { days: [0, 7] }, 'days.1'],
    ['a negative weekday', { days: [-1] }, 'days.0'],
    ['a non-integer weekday', { days: [1.5] }, 'days.0'],
    ['a non-numeric weekday', { days: ['senin'] }, 'days.0'],
    ['eight weekdays', { days: [0, 1, 2, 3, 4, 5, 6, 6] }, 'days'],
    ['a duplicate weekday', { days: [1, 3, 1] }, 'days'],
    ['a non-array schedule', { days: 'everyday' }, 'days'],
    // target
    ['a target of 0', { target: 0 }, 'target'],
    ['a negative target', { target: -3 }, 'target'],
    ['a target above 100', { target: 101 }, 'target'],
    ['a fractional target', { target: 2.5 }, 'target'],
    ['a numeric string target', { target: '5' }, 'target'],
    ['a missing target', { target: undefined }, 'target'],
    // unit
    ['a unit longer than 20 characters', { unit: 'u'.repeat(21) }, 'unit'],
    // createdOn
    ['month 13', { createdOn: '2026-13-01' }, 'createdOn'],
    ['day 40', { createdOn: '2026-11-40' }, 'createdOn'],
    ['30 February', { createdOn: '2026-02-30' }, 'createdOn'],
    ['29 February in a non-leap year', { createdOn: '2027-02-29' }, 'createdOn'],
    ['a datetime instead of a date key', { createdOn: NOW }, 'createdOn'],
    ['a date without zero padding', { createdOn: '2026-11-2' }, 'createdOn'],
    ['a slash-separated date', { createdOn: '2026/11/02' }, 'createdOn'],
    ['a numeric date', { createdOn: 20261102 }, 'createdOn'],
    // kind
    ['a kind outside the enum', { kind: 'run' }, 'kind'],
    // templateId
    ['an empty templateId (null means no template)', { templateId: '' }, 'templateId'],
    ['a templateId longer than 64 characters', { templateId: 't'.repeat(65) }, 'templateId'],
    // timestamps
    ['a missing createdAt', { createdAt: undefined }, 'createdAt'],
    ['a date-only createdAt', { createdAt: '2026-11-27' }, 'createdAt'],
    ['an updatedAt with a timezone offset', { updatedAt: OFFSET_ISO }, 'updatedAt'],
    ['an updatedAt without a zone', { updatedAt: ZONELESS_ISO }, 'updatedAt'],
    ['a non-ISO archivedAt', { archivedAt: 'yesterday' }, 'archivedAt'],
    ['a numeric deletedAt', { deletedAt: 0 }, 'deletedAt'],
    // userId
    ['an empty userId (null means no account)', { userId: '' }, 'userId'],
    ['a numeric userId', { userId: 42 }, 'userId'],
  ]

  it.each(rejections)('rejects %s', (_label, overrides, path) => {
    expectInvalidAt(habitSchema, makeHabit(overrides), path)
  })
})

describe('habitLogSchema', () => {
  it('accepts a complete valid log unchanged', () => {
    expect(habitLogSchema.parse(VALID_LOG)).toEqual(VALID_LOG)
  })

  it('accepts every status, zero counts and an account owner', () => {
    for (const status of LOG_STATUSES) {
      expectValid(habitLogSchema, makeLog({ status, count: status === 'done' ? 3 : 0 }))
    }
    expectValid(habitLogSchema, makeLog({ count: 0 }))
    expectValid(habitLogSchema, makeLog({ count: 100_000 }))
    expectValid(habitLogSchema, makeLog({ userId: 'user-123' }))
  })

  it.each([
    ['null', null],
    ['a string', 'done'],
    ['an array', []],
  ] as const)('rejects %s instead of an object', (_label, input) => {
    expectInvalidAt(habitLogSchema, input, '<root>')
  })

  const rejections: readonly Rejection[] = [
    ['an empty id', { id: '' }, 'id'],
    ['a missing habitId', { habitId: undefined }, 'habitId'],
    ['an empty habitId', { habitId: '' }, 'habitId'],
    ['31 November', { logDate: '2026-11-31' }, 'logDate'],
    ['a datetime instead of a date key', { logDate: NOW }, 'logDate'],
    ['a date without zero padding', { logDate: '2026-1-7' }, 'logDate'],
    ['a status outside done|skipped|missed', { status: 'finished' }, 'status'],
    ['an empty status', { status: '' }, 'status'],
    ['a negative count', { count: -1 }, 'count'],
    ['a fractional count', { count: 1.5 }, 'count'],
    ['a numeric string count', { count: '3' }, 'count'],
    ['a missing createdAt', { createdAt: undefined }, 'createdAt'],
    ['a date-only updatedAt', { updatedAt: '2026-11-27' }, 'updatedAt'],
    ['a non-ISO deletedAt', { deletedAt: 'nope' }, 'deletedAt'],
    ['an empty userId', { userId: '' }, 'userId'],
  ]

  it.each(rejections)('rejects %s', (_label, overrides, path) => {
    expectInvalidAt(habitLogSchema, makeLog(overrides), path)
  })
})

describe('journalEntrySchema', () => {
  it('accepts a complete valid entry unchanged', () => {
    expect(journalEntrySchema.parse(VALID_JOURNAL)).toEqual(VALID_JOURNAL)
  })

  it('accepts the length limits and an account owner', () => {
    expectValid(journalEntrySchema, makeJournal({ mood: 'm'.repeat(16) }))
    expectValid(journalEntrySchema, makeJournal({ note: 'n'.repeat(4000) }))
    expectValid(journalEntrySchema, makeJournal({ userId: 'user-123' }))
  })

  it('trims the note and drops MVP-only keys such as the entry time', () => {
    const parsed = journalEntrySchema.parse(makeJournal({ note: '  Hari bagus  ', time: '21:04' }))
    expect(parsed.note).toBe('Hari bagus')
    expect(parsed).not.toHaveProperty('time')
  })

  it.each([
    ['null', null],
    ['a string', 'Hari bagus'],
    ['an array', []],
  ] as const)('rejects %s instead of an object', (_label, input) => {
    expectInvalidAt(journalEntrySchema, input, '<root>')
  })

  const rejections: readonly Rejection[] = [
    ['an empty id', { id: '' }, 'id'],
    ['29 February in a non-leap year', { entryDate: '2027-02-29' }, 'entryDate'],
    ['a slash-separated date', { entryDate: '2026/11/26' }, 'entryDate'],
    ['an empty mood', { mood: '' }, 'mood'],
    ['a mood longer than 16 characters', { mood: 'm'.repeat(17) }, 'mood'],
    ['a missing note', { note: undefined }, 'note'],
    ['an empty note', { note: '' }, 'note'],
    ['a whitespace-only note', { note: ' \n ' }, 'note'],
    ['a note longer than 4000 characters', { note: 'n'.repeat(4001) }, 'note'],
    ['a numeric note', { note: 42 }, 'note'],
    ['a missing createdAt', { createdAt: undefined }, 'createdAt'],
    ['a non-ISO updatedAt', { updatedAt: 'today' }, 'updatedAt'],
    ['an empty userId', { userId: '' }, 'userId'],
  ]

  it.each(rejections)('rejects %s', (_label, overrides, path) => {
    expectInvalidAt(journalEntrySchema, makeJournal(overrides), path)
  })
})

describe('profileSettingsSchema', () => {
  it('accepts a complete valid profile unchanged', () => {
    expect(profileSettingsSchema.parse(VALID_PROFILE)).toEqual(VALID_PROFILE)
  })

  it('accepts an empty nickname, light theme, muted sound and an account owner', () => {
    expectValid(
      profileSettingsSchema,
      makeProfile({ nickname: '', theme: 'light', soundEnabled: false, userId: 'user-123' }),
    )
    expectValid(profileSettingsSchema, makeProfile({ nickname: 'n'.repeat(25) }))
  })

  it.each(['UTC', 'Asia/Jakarta', 'Asia/Kolkata', 'Europe/Paris'])(
    'accepts the IANA timezone %s',
    (timezone) => {
      expectValid(profileSettingsSchema, makeProfile({ timezone }))
    },
  )

  it('accepts a leap day as marathon start date', () => {
    expectValid(profileSettingsSchema, makeProfile({ marathonStartDate: '2028-02-29' }))
  })

  it.each([
    ['null', null],
    ['a string', 'dark'],
    ['an array', []],
  ] as const)('rejects %s instead of an object', (_label, input) => {
    expectInvalidAt(profileSettingsSchema, input, '<root>')
  })

  const rejections: readonly Rejection[] = [
    ['an id other than the literal "profile"', { id: 'settings' }, 'id'],
    ['a nickname longer than 25 characters', { nickname: 'n'.repeat(26) }, 'nickname'],
    ['a numeric nickname', { nickname: 42 }, 'nickname'],
    ['an empty timezone', { timezone: '' }, 'timezone'],
    ['a numeric timezone', { timezone: 42 }, 'timezone'],
    ['an unknown IANA timezone', { timezone: 'Mars/Olympus' }, 'timezone'],
    ['a theme outside dark|light', { theme: 'sepia' }, 'theme'],
    ['a non-boolean soundEnabled', { soundEnabled: 'yes' }, 'soundEnabled'],
    [
      '30 February as marathon start date',
      { marathonStartDate: '2026-02-30' },
      'marathonStartDate',
    ],
    ['a datetime instead of a date key', { marathonStartDate: NOW }, 'marathonStartDate'],
    ['a missing createdAt', { createdAt: undefined }, 'createdAt'],
    ['a non-ISO updatedAt', { updatedAt: 'today' }, 'updatedAt'],
    ['an empty userId', { userId: '' }, 'userId'],
  ]

  it.each(rejections)('rejects %s', (_label, overrides, path) => {
    expectInvalidAt(profileSettingsSchema, makeProfile(overrides), path)
  })
})

describe('gateResultSchema', () => {
  it('accepts a complete valid gate result unchanged', () => {
    expect(gateResultSchema.parse(VALID_GATE)).toEqual(VALID_GATE)
  })

  it('accepts every gate with every status', () => {
    for (const gateId of GATE_IDS) {
      for (const status of GATE_STATUSES) {
        expectValid(gateResultSchema, makeGate({ gateId, status }))
      }
    }
  })

  it('accepts a note (empty up to 500 characters) and an account owner', () => {
    expectValid(gateResultSchema, makeGate({ note: '' }))
    expectValid(gateResultSchema, makeGate({ note: 'n'.repeat(500) }))
    expectValid(gateResultSchema, makeGate({ userId: 'user-123' }))
  })

  it.each([
    ['null', null],
    ['a string', 'passed'],
    ['an array', []],
  ] as const)('rejects %s instead of an object', (_label, input) => {
    expectInvalidAt(gateResultSchema, input, '<root>')
  })

  const rejections: readonly Rejection[] = [
    ['an empty id', { id: '' }, 'id'],
    ['a gate id outside gate1|gate2|gate3', { gateId: 'gate4' }, 'gateId'],
    ['a numeric gate id', { gateId: 1 }, 'gateId'],
    ['a status outside passed|repeat|downgrade', { status: 'crushed it' }, 'status'],
    ['an empty status', { status: '' }, 'status'],
    ['a numeric note', { note: 42 }, 'note'],
    ['a note longer than 500 characters', { note: 'n'.repeat(501) }, 'note'],
    ['a missing createdAt', { createdAt: undefined }, 'createdAt'],
    ['a non-ISO updatedAt', { updatedAt: 'today' }, 'updatedAt'],
    ['an empty userId', { userId: '' }, 'userId'],
  ]

  it.each(rejections)('rejects %s', (_label, overrides, path) => {
    expectInvalidAt(gateResultSchema, makeGate(overrides), path)
  })
})

describe('backupFileSchema', () => {
  const DATA = VALID_BACKUP.data

  it('accepts a complete valid backup unchanged', () => {
    expect(backupFileSchema.parse(VALID_BACKUP)).toEqual(VALID_BACKUP)
  })

  it('accepts an empty backup without settings', () => {
    expectValid(
      backupFileSchema,
      makeBackup({ data: { habits: [], logs: [], journals: [], settings: null, gates: [] } }),
    )
  })

  it('accepts fractional seconds in exportedAt', () => {
    expectValid(backupFileSchema, makeBackup({ exportedAt: '2026-11-27T12:00:00.123456Z' }))
  })

  it('strips unknown keys at the top level and inside data', () => {
    const parsed = backupFileSchema.parse(
      makeBackup({ futureTopLevelKey: 'x', data: { ...DATA, futureDataKey: 'y' } }),
    )
    expect(parsed).toEqual(VALID_BACKUP)
  })

  it.each([
    ['null', null],
    ['a string', 'levelup-2027'],
    ['an array', []],
  ] as const)('rejects %s instead of an object', (_label, input) => {
    expectInvalidAt(backupFileSchema, input, '<root>')
  })

  const rejections: readonly Rejection[] = [
    ['another app id', { app: 'levelup-2027-v2' }, 'app'],
    ['a missing app id', { app: undefined }, 'app'],
    ['a newer version', { version: 2 }, 'version'],
    ['a string version', { version: '1' }, 'version'],
    ['a date-only exportedAt', { exportedAt: '2026-11-27' }, 'exportedAt'],
    ['an exportedAt with a timezone offset', { exportedAt: OFFSET_ISO }, 'exportedAt'],
    ['a missing data object', { data: undefined }, 'data'],
    ['a non-array habits list', { data: { ...DATA, habits: {} } }, 'data.habits'],
    [
      'a habit with target 0 inside the backup',
      { data: { ...DATA, habits: [makeHabit({ target: 0 })] } },
      'data.habits.0.target',
    ],
    [
      'a habit with weekday 7 inside the backup',
      { data: { ...DATA, habits: [makeHabit({ days: [7] })] } },
      'data.habits.0.days.0',
    ],
    [
      'a log with a negative count inside the backup',
      { data: { ...DATA, logs: [makeLog({ count: -1 })] } },
      'data.logs.0.count',
    ],
    [
      'a log with a bad status inside the backup',
      { data: { ...DATA, logs: [makeLog({ status: 'nope' })] } },
      'data.logs.0.status',
    ],
    [
      'a journal with an empty note inside the backup',
      { data: { ...DATA, journals: [makeJournal({ note: '' })] } },
      'data.journals.0.note',
    ],
    [
      'a profile with a bad theme inside the backup',
      { data: { ...DATA, settings: makeProfile({ theme: 'sepia' }) } },
      'data.settings.theme',
    ],
    [
      'a non-null, non-profile settings value',
      { data: { ...DATA, settings: 'dark' } },
      'data.settings',
    ],
    [
      'a gate with an unknown id inside the backup',
      { data: { ...DATA, gates: [makeGate({ gateId: 'gate9' })] } },
      'data.gates.0.gateId',
    ],
    [
      'a missing gates list',
      { data: { habits: [], logs: [], journals: [], settings: null } },
      'data.gates',
    ],
  ]

  it.each(rejections)('rejects %s', (_label, overrides, path) => {
    expectInvalidAt(backupFileSchema, makeBackup(overrides), path)
  })
})

describe('legacyStateSchema', () => {
  it('accepts any object shaped like the MVP localStorage state, untouched', () => {
    const state = {
      habits: [
        {
          id: 'h_1700000000000_101',
          name: 'Minum air',
          timeOfDay: 'pagi',
          days: [0, 1, 2, 3, 4, 5, 6],
          target: 8,
          createdAt: '2026-11-02',
        },
      ],
      logs: { '2026-11-26': { h_1700000000000_101: 'done' } },
      journals: { '2026-11-26': { mood: '🔥', note: 'Hari bagus', time: '21:04' } },
      xp: 320,
      level: 4,
      theme: 'light',
      soundEnabled: false,
      nickname: 'Budi',
      marathonStartDate: '2026-11-30',
      gateStatuses: { gate1: 'passed' },
    }
    expect(legacyStateSchema.parse(state)).toEqual(state)
  })

  it('accepts an empty object and any field values (mapping happens in the parser)', () => {
    for (const state of [{}, { habits: null }, { logs: [], xp: 'lots' }]) {
      expect(legacyStateSchema.parse(state)).toEqual(state)
    }
  })

  it.each([
    ['null', null],
    ['undefined', undefined],
    ['a JSON string', '{"habits":[]}'],
    ['a number', 42],
    ['a boolean', true],
    ['an empty array', []],
    ['an array of habits', [{ id: 'h_1' }]],
  ] as const)('rejects %s', (_label, input) => {
    expectInvalidAt(legacyStateSchema, input, '<root>')
  })
})
