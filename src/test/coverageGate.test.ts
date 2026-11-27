import { describe, expect, it } from 'vitest'
import { cliTestFilters, defaultTestFile, scopedCoverageThresholds } from './coverageGate'

const GATED = { statements: 90, branches: 90, functions: 90, lines: 90 }

const GATE = [
  { file: 'src/domain/legacy.ts', thresholds: GATED },
  { file: 'src/domain/schemas.ts', thresholds: GATED },
  { file: 'src/data/repositories.ts', thresholds: GATED },
  // Covered by another test file, so it declares that file explicitly.
  { file: 'src/data/hooks.ts', thresholds: GATED, tests: ['src/data/db.test.ts'] },
]

const ALL_FILES = [
  'src/data/hooks.ts',
  'src/data/repositories.ts',
  'src/domain/legacy.ts',
  'src/domain/schemas.ts',
]

function vitestArgv(...args: string[]): string[] {
  return ['node', '/repo/node_modules/vitest/vitest.mjs', ...args]
}

function enforcedFiles(...args: string[]): string[] {
  return Object.keys(scopedCoverageThresholds(GATE, vitestArgv(...args))).sort()
}

describe('cliTestFilters', () => {
  it('returns nothing for a full run', () => {
    expect(cliTestFilters(vitestArgv('run'))).toEqual([])
    expect(cliTestFilters(vitestArgv('run', '--coverage'))).toEqual([])
    expect(cliTestFilters(vitestArgv('run', '--', '--coverage'))).toEqual([])
  })

  it('reads bare words as filters, before or after a flag', () => {
    expect(cliTestFilters(vitestArgv('run', 'src/a.test.ts', '--coverage'))).toEqual([
      'src/a.test.ts',
    ])
    expect(cliTestFilters(vitestArgv('run', '--coverage', 'src/a.test.ts'))).toEqual([
      'src/a.test.ts',
    ])
    expect(cliTestFilters(vitestArgv('run', 'src/data', 'src/lib', '--coverage'))).toEqual([
      'src/data',
      'src/lib',
    ])
  })

  it('works without a command word', () => {
    expect(cliTestFilters(vitestArgv('src/a.test.ts', '--coverage'))).toEqual(['src/a.test.ts'])
  })

  it('never reads an option value as a filter', () => {
    expect(cliTestFilters(vitestArgv('run', '-t', 'legacy', '--coverage'))).toEqual([])
    expect(cliTestFilters(vitestArgv('run', '--testNamePattern', 'legacy', '--coverage'))).toEqual(
      [],
    )
    expect(cliTestFilters(vitestArgv('run', '--coverage.reportsDirectory', 'src'))).toEqual([])
    expect(cliTestFilters(vitestArgv('run', '--config', 'vitest.config.ts', '--coverage'))).toEqual(
      [],
    )
  })

  it('keeps reading filters after a consumed option value', () => {
    expect(cliTestFilters(vitestArgv('run', '-t', 'legacy', 'src/a.test.ts'))).toEqual([
      'src/a.test.ts',
    ])
  })

  it('returns nothing for command lines that are not vitest', () => {
    expect(cliTestFilters(['node', '/repo/node_modules/vite/bin/vite.js', 'build'])).toEqual([])
    expect(
      cliTestFilters(['node', '/repo/node_modules/vite/bin/vite.js', '--config', 'x']),
    ).toEqual([])
    expect(cliTestFilters(['node'])).toEqual([])
  })
})

describe('defaultTestFile', () => {
  it('derives the test file next to the source file', () => {
    expect(defaultTestFile('src/domain/legacy.ts')).toBe('src/domain/legacy.test.ts')
    expect(defaultTestFile('src/app/AppShell.tsx')).toBe('src/app/AppShell.test.tsx')
  })
})

describe('scopedCoverageThresholds', () => {
  it('enforces every entry on a full run', () => {
    expect(enforcedFiles('run', '--coverage')).toEqual(ALL_FILES)
    expect(enforcedFiles('run')).toEqual(ALL_FILES)
  })

  it('scopes a single test file to the file it covers', () => {
    expect(enforcedFiles('run', 'src/domain/legacy.test.ts', '--coverage')).toEqual([
      'src/domain/legacy.ts',
    ])
  })

  it('scopes a directory to the files tested inside it', () => {
    expect(enforcedFiles('run', 'src/data', '--coverage')).toEqual([
      'src/data/hooks.ts',
      'src/data/repositories.ts',
    ])
  })

  it('accepts absolute paths and bare names as filters', () => {
    expect(enforcedFiles('run', '/repo/src/domain/legacy.test.ts', '--coverage')).toEqual([
      'src/domain/legacy.ts',
    ])
    expect(enforcedFiles('run', 'schemas', '--coverage')).toEqual(['src/domain/schemas.ts'])
  })

  it('recognises a filter written after the --coverage flag', () => {
    expect(enforcedFiles('run', '--coverage', 'src/domain/schemas.test.ts')).toEqual([
      'src/domain/schemas.ts',
    ])
  })

  it('uses the declared test file when a file is covered by another test', () => {
    expect(enforcedFiles('run', 'src/data/db.test.ts', '--coverage')).toEqual(['src/data/hooks.ts'])
    // hooks.ts has no hooks.test.ts, so a filter by its own name selects nothing.
    expect(enforcedFiles('run', 'src/data/hooks.test.ts', '--coverage')).toEqual(ALL_FILES)
  })

  it('keeps the whole gate when the filters select no gated test file', () => {
    expect(enforcedFiles('run', 'src/app/AppShell.test.tsx', '--coverage')).toEqual(ALL_FILES)
    expect(enforcedFiles('run', '-t', 'legacy', '--coverage')).toEqual(ALL_FILES)
    expect(enforcedFiles('build')).toEqual(ALL_FILES)
  })

  it('maps every enforced file to its own thresholds', () => {
    const scoped = scopedCoverageThresholds(GATE, vitestArgv('run', '--coverage'))
    expect(Object.keys(scoped).sort()).toEqual(ALL_FILES)
    for (const entry of GATE) {
      expect(scoped[entry.file]).toBe(entry.thresholds)
    }
  })
})
