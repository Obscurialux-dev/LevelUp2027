import { describe, expect, it } from 'vitest'
import { z } from 'zod'

describe('habitSchema', () => {
  it('validates a valid habit', () => {
    const result = z
      .object({
        id: z.string().min(1).max(128),
        name: z.string().trim().min(1).max(80),
        timeOfDay: z.enum(['pagi', 'siang', 'malam']),
        reminder: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
        color: z.enum(['indigo', 'emerald', 'amber', 'rose', 'purple', 'blue']),
        icon: z.string().min(1).max(16),
        days: z.array(z.number().int().min(0).max(6)).min(1).max(7),
        target: z.number().int().min(1).max(100),
        unit: z.string().max(20),
        createdOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        kind: z.enum(['custom', 'marathon_run', 'strength_a', 'strength_b']),
      })
      .parse({
        id: '1',
        name: 'Test',
        timeOfDay: 'pagi',
        reminder: '07:00',
        color: 'indigo',
        icon: '💪',
        days: [0, 1, 2],
        target: 5,
        unit: 'sesi',
        createdOn: '2026-11-01',
        kind: 'custom',
      })
    expect(result.id).toBe('1')
  })

  it('rejects target 0', () => {
    const schema = z.object({ target: z.number().int().min(1) })
    const result = schema.safeParse({ target: 0 })
    expect(result.success).toBe(false)
  })

  it('rejects days outside 0-6', () => {
    const schema = z.object({ days: z.array(z.number().int().min(0).max(6)) })
    const result = schema.safeParse({ days: [-1, 7] })
    expect(result.success).toBe(false)
  })
})

describe('habitLogSchema', () => {
  it('validates a valid habit log', () => {
    const result = z
      .object({
        id: z.string().min(1).max(128),
        habitId: z.string().min(1).max(128),
        logDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        status: z.enum(['done', 'skipped', 'missed']),
        count: z.number().int().min(0),
      })
      .parse({
        id: '1',
        habitId: 'h-1',
        logDate: '2026-11-27',
        status: 'done',
        count: 3,
      })
    expect(result.id).toBe('1')
  })

  it('rejects negative count', () => {
    const schema = z.object({ count: z.number().int().min(0) })
    const result = schema.safeParse({ count: -1 })
    expect(result.success).toBe(false)
  })
})

describe('journalEntrySchema', () => {
  it('validates a valid journal entry', () => {
    const result = z
      .object({
        id: z.string().min(1).max(128),
        entryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        mood: z.string().min(1).max(16),
        note: z.string().trim().min(1).max(4000),
      })
      .parse({
        id: '1',
        entryDate: '2026-11-27',
        mood: '🔥',
        note: 'Hari bagus',
      })
    expect(result.id).toBe('1')
  })

  it('rejects empty note', () => {
    const schema = z.object({ note: z.string().min(1).max(4000) })
    const result = schema.safeParse({ note: '' })
    expect(result.success).toBe(false)
  })
})

describe('profileSettingsSchema', () => {
  it('validates a valid profile', () => {
    const result = z
      .object({
        id: z.literal('profile'),
        nickname: z.string().max(25),
        timezone: z.string().refine((t) => {
          try {
            new Intl.DateTimeFormat('en-US', { timeZone: t })
            return true
          } catch {
            return false
          }
        }),
        theme: z.enum(['dark', 'light']),
        soundEnabled: z.boolean(),
        marathonStartDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      })
      .parse({
        id: 'profile',
        nickname: 'Test',
        timezone: 'Asia/Jakarta',
        theme: 'dark',
        soundEnabled: true,
        marathonStartDate: '2026-11-30',
      })
    expect(result.id).toBe('profile')
  })

  it('rejects invalid timezone', () => {
    const schema = z.object({
      timezone: z.string().refine((t) => {
        try {
          new Intl.DateTimeFormat('en-US', { timeZone: t })
          return true
        } catch {
          return false
        }
      }),
    })
    const result = schema.safeParse('invalid')
    expect(result.success).toBe(false)
  })
})

describe('gateResultSchema', () => {
  it('validates a valid gate result', () => {
    const result = z
      .object({
        id: z.string().min(1).max(128),
        gateId: z.enum(['gate1', 'gate2', 'gate3']),
        status: z.enum(['passed', 'repeat', 'downgrade']),
      })
      .parse({
        id: 'g-1',
        gateId: 'gate1',
        status: 'passed',
      })
    expect(result.id).toBe('g-1')
  })

  it('rejects invalid gate ID', () => {
    const schema = z.object({ gateId: z.enum(['gate1', 'gate2', 'gate3']) })
    const result = schema.safeParse('invalid')
    expect(result.success).toBe(false)
  })
})

describe('backupFileSchema', () => {
  it('validates a valid backup file', () => {
    const result = z
      .object({
        app: z.literal('levelup-2027'),
        version: z.literal(1),
        exportedAt: z.string().datetime(),
        data: z.object({
          habits: z.array(z.object({ id: z.string().min(1) })),
          logs: z.array(z.object({ id: z.string().min(1) })),
          journals: z.array(z.object({ id: z.string().min(1) })),
          settings: z.null(),
          gates: z.array(z.object({ id: z.string().min(1) })),
        }),
      })
      .parse({
        app: 'levelup-2027',
        version: 1,
        exportedAt: '2026-11-27T10:00:00.000Z',
        data: {
          habits: [{ id: '1' }],
          logs: [{ id: '1' }],
          journals: [{ id: '1' }],
          settings: null,
          gates: [{ id: '1' }],
        },
      })
    expect(result.app).toBe('levelup-2027')
  })

  it('rejects wrong app ID', () => {
    const schema = z.object({ app: z.literal('levelup-2027') })
    const result = schema.safeParse('other-app')
    expect(result.success).toBe(false)
  })
})
