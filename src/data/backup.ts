import type { BackupFile } from '@/domain/schemas'
import { BACKUP_APP_ID, BACKUP_VERSION, backupFileSchema } from '@/domain/schemas'
import type { LegacyParseOptions, LegacyRowIssue } from '@/domain/legacy'
import { parseLegacyState } from '@/domain/legacy'
import type { ApplySnapshotReport, DataSnapshot, ImportMode } from './repositories'
import { applySnapshot, readSnapshot } from './repositories'
import { nowIso } from './repositories'

export { BACKUP_APP_ID, BACKUP_VERSION }

export interface ImportCounts {
  habits: number
  logs: number
  journals: number
  gates: number
  settings: number
}

export interface ImportReport {
  mode: ImportMode
  counts: ImportCounts
  warnings: string[]
  skipped: LegacyRowIssue[]
}

export class BackupValidationError extends Error {
  readonly issues: string[]

  constructor(issues: string[]) {
    super(`Backup tidak valid: ${issues.join('; ')}`)
    this.name = 'BackupValidationError'
    this.issues = issues
  }
}

function toCounts(report: ApplySnapshotReport): ImportCounts {
  return {
    habits: report.habits,
    logs: report.logs,
    journals: report.journals,
    gates: report.gates,
    settings: report.settings,
  }
}

/** Versioned full backup. Includes tombstones so a restore is lossless. */
export async function exportAll(): Promise<BackupFile> {
  const snapshot = await readSnapshot()
  const file: BackupFile = {
    app: BACKUP_APP_ID,
    version: BACKUP_VERSION,
    exportedAt: nowIso(),
    data: snapshot,
  }
  return backupFileSchema.parse(file)
}

export async function exportAllJson(space = 2): Promise<string> {
  return JSON.stringify(await exportAll(), null, space)
}

/**
 * Import the MVP `levelup2027.v1` payload. Never throws for bad rows; the report
 * lists what was skipped. The write itself is one atomic Dexie transaction.
 */
export async function importLegacyMvp(
  input: unknown,
  options: LegacyParseOptions & { mode?: ImportMode } = {},
): Promise<ImportReport> {
  const parsed = parseLegacyState(input, options)

  // A payload-level skip means the input was not an MVP state object at all:
  // there is nothing to import, so do not touch the DB (not even a default
  // profile — that would silently overwrite the user's local settings).
  if (parsed.skipped.some((issue) => issue.row === 'payload')) {
    return {
      mode: options.mode ?? 'merge',
      counts: { habits: 0, logs: 0, journals: 0, gates: 0, settings: 0 },
      warnings: parsed.warnings,
      skipped: parsed.skipped,
    }
  }

  const snapshot: DataSnapshot = {
    habits: parsed.habits,
    logs: parsed.logs,
    journals: parsed.journals,
    settings: parsed.profile,
    gates: parsed.gates,
  }

  const applied = await applySnapshot(snapshot, options.mode ?? 'merge')
  return {
    mode: applied.mode,
    counts: toCounts(applied),
    warnings: parsed.warnings,
    skipped: parsed.skipped,
  }
}

function parseJson(input: unknown): unknown {
  if (typeof input !== 'string') return input
  try {
    return JSON.parse(input)
  } catch {
    throw new BackupValidationError(['Payload bukan JSON yang valid'])
  }
}

/** Restore a LevelUp backup (merge by default so local data is never discarded). */
export async function importBackup(
  input: unknown,
  options: { mode?: ImportMode } = {},
): Promise<ImportReport> {
  const parsedJson = parseJson(input)
  const result = backupFileSchema.safeParse(parsedJson)
  if (!result.success) {
    throw new BackupValidationError(
      result.error.issues.map(
        (issue) => `${issue.path.map(String).join('.') || '(root)'}: ${issue.message}`,
      ),
    )
  }

  const applied = await applySnapshot(result.data.data, options.mode ?? 'merge')
  return {
    mode: applied.mode,
    counts: toCounts(applied),
    warnings: [],
    skipped: [],
  }
}
