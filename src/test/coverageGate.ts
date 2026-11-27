/**
 * Per-file coverage gate scoping.
 *
 * Vitest checks a threshold against every file in the coverage report, and a
 * file is in the report whenever anything imported it. Running a single test
 * file therefore also reports everything its imports touch, at partial
 * coverage. A threshold is only meaningful for a file whose own tests ran, so
 * a full run enforces every gate entry and a filtered run only the entries
 * whose own test file was selected (DECISIONS D-37).
 *
 * Reading the command line errs toward enforcing more: a bare word is treated
 * as a test filter only when it does not follow an option, and filters that
 * select no gated test file leave the whole gate in place.
 */

export interface CoverageThresholds {
  statements: number
  branches: number
  functions: number
  lines: number
}

export interface CoverageGateEntry {
  /** Source file as it appears in the coverage report. */
  file: string
  thresholds: CoverageThresholds
  /** Test files responsible for covering `file`. Defaults to `<file>.test.ts(x)`. */
  tests?: readonly string[]
}

/** Options that are flags, so a bare word after one of them is a test filter. */
const FLAG_OPTIONS: ReadonlySet<string> = new Set(['--run', '--watch', '-w', '--coverage'])

/** Subcommands of `vitest`; the command word is not a filter. */
const COMMANDS: ReadonlySet<string> = new Set([
  'run',
  'watch',
  'dev',
  'bench',
  'init',
  'list',
  'install',
])

/** The test file that covers `file` by convention: `legacy.ts` -> `legacy.test.ts`. */
export function defaultTestFile(file: string): string {
  return file.replace(/\.tsx?$/, (extension) => `.test.${extension.slice(1)}`)
}

/** Positional test filters of a `vitest` command line; empty for a full run. */
export function cliTestFilters(argv: readonly string[]): string[] {
  const script = argv[1]
  if (!script || !/^vitest(\.(m|c)?js)?$/.test(script.split(/[\\/]/).pop() ?? '')) {
    return []
  }

  const filters: string[] = []
  let expectsValue = false
  let commandSeen = false
  for (const arg of argv.slice(2)) {
    if (arg === '--') continue
    if (arg.startsWith('-')) {
      expectsValue = !FLAG_OPTIONS.has(arg)
      continue
    }
    if (expectsValue) {
      expectsValue = false
      continue
    }
    if (!commandSeen && COMMANDS.has(arg)) {
      commandSeen = true
      continue
    }
    filters.push(arg)
  }
  return filters
}

/**
 * The gate entries to enforce for this command line, keyed by source file in
 * the shape vitest's `coverage.thresholds` expects.
 */
export function scopedCoverageThresholds(
  entries: readonly CoverageGateEntry[],
  argv: readonly string[],
): Record<string, CoverageThresholds> {
  const filters = cliTestFilters(argv)
  const selected =
    filters.length === 0
      ? entries
      : entries.filter((entry) => {
          const tests = entry.tests ?? [defaultTestFile(entry.file)]
          return tests.some((test) =>
            filters.some((filter) => test.includes(filter) || filter.includes(test)),
          )
        })

  // Filters that select no gated test file (another suite, a misread option
  // value) must not switch the gate off.
  const enforced = selected.length > 0 ? selected : entries
  return Object.fromEntries(enforced.map((entry) => [entry.file, entry.thresholds] as const))
}
