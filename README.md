# LevelUp 2027

Habit, journal, and marathon-training PWA — a production port of
[`legacy/mvp.html`](./legacy/mvp.html). Local-first: check-ins, journal entries,
statistics, and coach actions work without a network and sync later.

The user starts the 24-week zero-to-full-marathon plan on **2026-11-30**.
Phases 0–3 ship a deployable, installable local-only app before any Supabase
work begins.

## Status

**Phases 0–3 are complete.** The app is a full local-first PWA: every MVP
feature (Today, Stats, Journal, Coach, Settings), an installable manifest with
offline service worker (`injectManifest` + precache), update/install UX,
import from the MVP, and a Vercel-ready deploy config. Supabase (auth, sync,
push) starts in Phase 4.

See [`docs/ROADMAP.md`](./docs/ROADMAP.md) for the phase gates and
[`docs/DECISIONS.md`](./docs/DECISIONS.md) for MVP defects and their resolutions.

## Stack

- Vite + React 19 + TypeScript (strict)
- Tailwind CSS v4 (CSS-first `@theme` tokens)
- React Router
- Lucide icons, self-hosted Inter + JetBrains Mono via Fontsource
- Vitest + Testing Library, Playwright skeleton
- ESLint, Prettier, Husky + lint-staged
- pnpm, GitHub Actions, Vercel
- Dexie (IndexedDB, offline-first), `vite-plugin-pwa` (`injectManifest`)
- Planned: Supabase (auth/Postgres/RLS/Edge Functions), Web Push

## Requirements

- Node.js `>=22.22.2` (Node 24 LTS or 26 recommended)
- pnpm `>=10` (`corepack enable` or `npm i -g pnpm@10`)

## Commands

```bash
pnpm install          # install dependencies and set up Husky
pnpm dev              # http://localhost:5173
pnpm build            # typecheck + production build
pnpm preview          # serve the production build locally
pnpm typecheck        # tsc --build --pretty false
pnpm lint             # ESLint
pnpm format           # Prettier write
pnpm format:check     # Prettier check
pnpm test             # Vitest (single run)
pnpm test:watch       # Vitest watch
pnpm test:coverage    # Vitest + coverage (domain target: >=90% in Phase 1)
pnpm test:e2e:install # install Playwright Chromium
pnpm test:e2e         # Playwright smoke test (builds + previews)
```

## Project structure

```text
src/
├── app/                 # shell, routing, providers
│   ├── layout/          # AppShell, Header, BottomNav
│   └── providers/       # ThemeProvider
├── components/          # reusable UI
├── features/            # today, coach, stats, journal, settings
├── domain/              # Phase 1: pure scheduling/streak/XP/plan modules
├── data/                # Phase 1: Dexie schema + repositories
├── lib/                 # date/ids/storage/sound helpers
├── services/            # Phase 4+: Supabase, auth, push
├── styles/              # Tailwind entry + theme tokens
├── test/                # Vitest setup
└── types/               # env + shared types
```

`legacy/` is read-only reference material. Do not edit `legacy/mvp.html`; port
behavior from it.

## Environment

Copy `.env.example` to `.env.local` for local overrides:

```bash
cp .env.example .env.local
```

Only public values may use `VITE_*`. Never put a Supabase service-role key or a
VAPID private key in the client. Phase 4+ uses the anon key under RLS; Phase 6+
keeps VAPID secrets in Edge Function secrets.

`VITE_APP_TIMEZONE` defaults to `Asia/Jakarta`. Date keys are local calendar
dates, never UTC `toISOString()` days.

## Deploy to Vercel

1. Push the repo to GitHub and import it into Vercel ("Add New… → Project").
2. Framework preset: **Vite**. Build command: `pnpm build`. Output directory:
   `dist`. Install command: `pnpm install` (Node 22+, pnpm 10).
3. Environment variables for Production/Preview — copy the public values from
   `.env.example`:
   - `VITE_APP_TIMEZONE` — optional, defaults to `Asia/Jakarta`
   - `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` — Phase 4+ (optional today)
     Never add a service-role key or VAPID private key; those live in Supabase
     Edge Function secrets only.
4. `vercel.json` (already in-repo) provides the SPA rewrite, security headers,
   a first CSP, immutable caching for hashed assets, and `no-cache` for
   `/sw.js` + `/manifest.webmanifest`.
5. Lighthouse runs on every PR via `.github/workflows/lighthouse.yml`
   (performance/accessibility/best-practices ≥ 90 + manifest installable).

GitHub Actions (`.github/workflows/ci.yml`) runs typecheck, lint, test, and
build on every PR and on `main`.

## Install on phone

Deploy first, then open the deployed URL:

- **Android (Chrome)**: tap the "Install aplikasi" button in Settings, or use
  the browser's install banner. The app opens fullscreen from its own icon.
- **Desktop (Chrome/Edge)**: install icon in the address bar.
- **iPhone/iPad (Safari)**: tap **Share** (⬆️) → **"Add to Home Screen"** →
  **Add**. Settings shows this instruction card on iOS automatically.

The app is a PWA: after install it runs standalone, works fully offline
(check-ins, journal, stats, coach), and shows a "Versi baru tersedia — Muat
ulang" toast when an update is available.

## Documentation

- [`AGENTS.md`](./AGENTS.md) — engineering contract, folder rules, domain invariants, DoD
- [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) — local-first architecture and data flow
- [`docs/DECISIONS.md`](./docs/DECISIONS.md) — MVP bugs/ambiguities and resolutions
- [`docs/MIGRATION.md`](./docs/MIGRATION.md) — one-line MVP export + import mapping
- [`docs/ROADMAP.md`](./docs/ROADMAP.md) — phase plan and acceptance criteria
- [`legacy/mvp.html`](./legacy/mvp.html) — behavior reference

## Notes

- The original `legacy/AGENTS.md` was empty. `AGENTS.md` at the repo root was
  reconstructed from the product brief and MVP behavior; see D-01 in
  `docs/DECISIONS.md`.
- Phase 0 intentionally has no service worker, IndexedDB, or backend. The app
  cannot lose domain data because it does not write any yet.
