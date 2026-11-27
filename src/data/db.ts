import Dexie from 'dexie'
import type { EntityTable } from 'dexie'
import type { GateResult, Habit, HabitLog, JournalEntry, ProfileSettings } from '@/domain/schemas'

export type OutboxEntity = 'habit' | 'log' | 'journal' | 'profile' | 'gate'
export type OutboxOperation = 'upsert' | 'delete'

/** Reserved for Phase 5. The table exists now so no schema migration is needed later. */
export interface OutboxItem {
  id: string
  entity: OutboxEntity
  entityId: string
  op: OutboxOperation
  payload: string
  createdAt: string
  attempts: number
}

export class LevelUpDatabase extends Dexie {
  habits!: EntityTable<Habit, 'id'>
  logs!: EntityTable<HabitLog, 'id'>
  journals!: EntityTable<JournalEntry, 'id'>
  settings!: EntityTable<ProfileSettings, 'id'>
  gates!: EntityTable<GateResult, 'id'>
  outbox!: EntityTable<OutboxItem, 'id'>

  constructor(name = 'levelup-2027') {
    super(name)

    this.version(1).stores({
      habits: 'id, kind, createdOn, archivedAt, deletedAt, updatedAt, *days',
      logs: 'id, habitId, logDate, &[habitId+logDate], deletedAt, updatedAt',
      journals: 'id, &entryDate, deletedAt, updatedAt',
      settings: 'id, updatedAt',
      gates: 'id, &gateId, status, updatedAt',
      outbox: 'id, entity, entityId, createdAt, attempts',
    })
  }
}

export const db = new LevelUpDatabase()
