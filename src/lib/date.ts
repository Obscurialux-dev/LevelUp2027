/**
 * Local calendar-date helpers.
 *
 * A "day" in LevelUp is the user's local calendar date encoded as YYYY-MM-DD.
 * Never derive a day key from `toISOString()`: that switches to UTC and can move
 * the date around midnight. Arithmetic here is done on calendar components so
 * DST transitions never produce fractional days.
 */

export type DateKey = string

const DATE_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/
const MS_PER_DAY = 86_400_000

const MONTHS_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
] as const

export const WEEKDAYS_SHORT_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'] as const

interface CalendarParts {
  year: number
  month: number
  day: number
}

function readParts(key: string): CalendarParts | null {
  const match = DATE_KEY_PATTERN.exec(key)
  if (!match) return null

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (month < 1 || month > 12 || day < 1 || day > 31) return null

  const check = new Date(year, month - 1, day)
  if (check.getFullYear() !== year || check.getMonth() !== month - 1 || check.getDate() !== day) {
    return null
  }

  return { year, month, day }
}

export function isValidDateKey(value: unknown): value is DateKey {
  return typeof value === 'string' && readParts(value) !== null
}

export function parseDateKey(key: DateKey): Date {
  const parts = readParts(key)
  if (!parts) {
    throw new RangeError(`Invalid date key: ${key}`)
  }
  return new Date(parts.year, parts.month - 1, parts.day)
}

export function formatDateKey(date: Date): DateKey {
  if (Number.isNaN(date.getTime())) {
    throw new RangeError('Cannot format an invalid Date')
  }
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/** Local "today" for the device. Prefer `todayKeyInTimeZone` when a profile zone exists. */
export function todayKey(now: Date = new Date()): DateKey {
  return formatDateKey(now)
}

/** "Today" in an IANA timezone, independent of the device timezone. */
export function todayKeyInTimeZone(timeZone: string, now: Date = new Date()): DateKey {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })

  const parts = formatter.formatToParts(now)
  const get = (type: Intl.DateTimeFormatPartTypes): string | undefined =>
    parts.find((part) => part.type === type)?.value

  const year = get('year')
  const month = get('month')
  const day = get('day')
  if (!year || !month || !day) {
    throw new RangeError(`Unable to resolve date in timezone: ${timeZone}`)
  }

  return `${year}-${month}-${day}`
}

/** Add (or subtract) calendar days. Month/year boundaries and leap days are handled. */
export function addDays(key: DateKey, amount: number): DateKey {
  if (!Number.isInteger(amount)) {
    throw new RangeError('addDays expects an integer day amount')
  }
  const date = parseDateKey(key)
  date.setDate(date.getDate() + amount)
  return formatDateKey(date)
}

/** Whole calendar days from `earlier` to `later` (later - earlier). */
export function diffCalendarDays(later: DateKey, earlier: DateKey): number {
  const a = readParts(later)
  const b = readParts(earlier)
  if (!a || !b) {
    throw new RangeError('diffCalendarDays expects two valid date keys')
  }

  const utcLater = Date.UTC(a.year, a.month - 1, a.day)
  const utcEarlier = Date.UTC(b.year, b.month - 1, b.day)
  return Math.round((utcLater - utcEarlier) / MS_PER_DAY)
}

/** Weekday for a date key: 0 = Sunday … 6 = Saturday (same as Date#getDay). */
export function weekday(key: DateKey): number {
  return parseDateKey(key).getDay()
}

/** Monday-first start of week by default, matching the MVP calendar. */
export function startOfWeek(key: DateKey, weekStartsOn: number = 1): DateKey {
  if (!Number.isInteger(weekStartsOn) || weekStartsOn < 0 || weekStartsOn > 6) {
    throw new RangeError('weekStartsOn must be an integer between 0 and 6')
  }
  const offset = (weekday(key) - weekStartsOn + 7) % 7
  return addDays(key, -offset)
}

export function endOfWeek(key: DateKey, weekStartsOn: number = 1): DateKey {
  return addDays(startOfWeek(key, weekStartsOn), 6)
}

/** Inclusive range of date keys. */
export function rangeDays(start: DateKey, end: DateKey): DateKey[] {
  const distance = diffCalendarDays(end, start)
  if (distance < 0) {
    throw new RangeError('rangeDays start must not be after end')
  }

  const result: DateKey[] = []
  for (let index = 0; index <= distance; index += 1) {
    result.push(addDays(start, index))
  }
  return result
}

export function compareDateKeys(a: DateKey, b: DateKey): number {
  if (a === b) return 0
  return a < b ? -1 : 1
}

export function isDateKeyBefore(a: DateKey, b: DateKey): boolean {
  return a < b
}

export function clampDateKey(value: DateKey, min: DateKey, max: DateKey): DateKey {
  if (value < min) return min
  if (value > max) return max
  return value
}

/** "30 Nov" — short Indonesian display, matching the MVP plan labels. */
export function formatDayMonthId(key: DateKey): string {
  const parts = readParts(key)
  if (!parts) {
    throw new RangeError(`Invalid date key: ${key}`)
  }
  const month = MONTHS_SHORT_ID[parts.month - 1]
  return `${parts.day} ${month}`
}

/** "30 Nov – 6 Des" — en dash like the MVP plan. */
export function formatWeekRangeId(start: DateKey, end: DateKey): string {
  return `${formatDayMonthId(start)} – ${formatDayMonthId(end)}`
}

/** "16 Mei 2027" — used for the race date and long display labels. */
export function formatLongDateId(key: DateKey): string {
  const parts = readParts(key)
  if (!parts) {
    throw new RangeError(`Invalid date key: ${key}`)
  }
  return `${parts.day} ${MONTHS_SHORT_ID[parts.month - 1]} ${parts.year}`
}
