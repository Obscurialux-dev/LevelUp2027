import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'
import { scopedCoverageThresholds } from './src/test/coverageGate'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    target: 'es2022',
    sourcemap: true,
  },
  server: {
    port: 5173,
  },
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    setupFiles: ['./src/test/setup.ts'],
    css: true,
    restoreMocks: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      reportsDirectory: './coverage',
      // No `include` glob: vitest then reports only files imported by the
      // running tests. Per-task verify commands run a single test file, and a
      // glob would report every not-yet-tested file at 0% (DECISIONS D-37).
      exclude: [
        'src/**/*.test.{ts,tsx}',
        'src/test/**',
        'src/main.tsx',
        'src/app/routes.tsx',
        'src/types/**',
      ],
      // Phase 1 gate (DECISIONS D-37): every Phase 1 file must clear its
      // threshold, but per-task verify commands run a single test file, which
      // also reports everything its imports touch at partial coverage. The
      // gate is therefore scoped to the test files named on the command line;
      // a full run (T1.8) enforces every entry. Entries are added as each
      // task's tests land and are never lowered or removed.
      thresholds: scopedCoverageThresholds(
        [
          {
            file: 'src/domain/legacy.ts',
            thresholds: { statements: 90, branches: 90, functions: 90, lines: 90 },
          },
          {
            file: 'src/domain/schemas.ts',
            thresholds: { statements: 90, branches: 90, functions: 90, lines: 90 },
          },
          {
            file: 'src/domain/marathon.ts',
            thresholds: { statements: 90, branches: 90, functions: 90, lines: 90 },
          },
          {
            file: 'src/domain/stats.ts',
            thresholds: { statements: 90, branches: 90, functions: 90, lines: 90 },
          },
          {
            file: 'src/data/repositories.ts',
            thresholds: { statements: 90, branches: 90, functions: 90, lines: 90 },
          },
        ],
        process.argv,
      ),
    },
  },
})
