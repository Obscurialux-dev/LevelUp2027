/**
 * Run a SQL file (e.g. the pgTAP suite) against a Supabase Postgres URL.
 *
 * Usage: pnpm db:sql -- <file>            # reads SUPABASE_DB_URL from env
 *    or: node scripts/db-sql.mjs <file> <url>
 *
 * Counts pgTAP `ok N` / `not ok N` rows and exits non-zero on any failure.
 */
import { readFileSync } from 'node:fs'
import postgres from 'postgres'

const file = process.argv[2] ?? 'supabase/tests/rls-test.sql'
const url = process.argv[3] ?? process.env.SUPABASE_DB_URL

if (!url) {
  console.error('SUPABASE_DB_URL missing (env or argv[3])')
  process.exit(2)
}

const sql = postgres(url, { max: 1, connect_timeout: 15, idle_timeout: 5 })
let passed = 0
let failed = 0
const failures = []

try {
  const results = await sql.unsafe(readFileSync(file, 'utf8'))
  for (const rows of results) {
    if (!Array.isArray(rows)) continue
    for (const row of rows) {
      const text = typeof row === 'string' ? row : String(row?.result ?? '')
      if (/^ok\s/.test(text)) passed += 1
      else if (/^not ok\s/.test(text)) {
        failed += 1
        failures.push(text)
      }
    }
  }
  console.log(`pgTAP: ${passed} passed, ${failed} failed`)
  for (const failure of failures) console.log('  FAIL:', failure)
} finally {
  await sql.end({ timeout: 2 }).catch(() => {})
}

process.exit(failed > 0 ? 1 : 0)
