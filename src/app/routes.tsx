import { lazy, Suspense } from 'react'
import type { ReactElement } from 'react'
import { Navigate } from 'react-router-dom'
import type { RouteObject } from 'react-router-dom'
import { AppShell } from './layout/AppShell'
import { AuthCallback } from '@/features/auth/AuthCallback'
import { AuthScreen } from '@/features/auth/AuthScreen'
import { WelcomePage } from '@/features/auth/WelcomePage'
import { NotFoundPage } from '@/features/not-found/NotFoundPage'
import { SettingsPage } from '@/features/settings/SettingsPage'
import { TodayPage } from '@/features/today/TodayPage'

// Heavy secondary tabs load on demand to keep the initial bundle small
// (Phase 3 target: initial JS < 200 KB gzip).
const CoachPage = lazy(() =>
  import('@/features/coach/CoachPage').then((m) => ({ default: m.CoachPage })),
)
const StatsPage = lazy(() =>
  import('@/features/stats/StatsPage').then((m) => ({ default: m.StatsPage })),
)
const JournalPage = lazy(() =>
  import('@/features/journal/JournalPage').then((m) => ({ default: m.JournalPage })),
)

function RouteSuspense({ children }: { children: ReactElement }): ReactElement {
  return (
    <Suspense
      fallback={
        <div role="status" className="py-16 text-center text-xs font-bold text-slate-400">
          Memuat…
        </div>
      }
    >
      {children}
    </Suspense>
  )
}

export const routes: RouteObject[] = [
  { path: '/welcome', element: <WelcomePage /> },
  { path: '/auth', element: <AuthScreen /> },
  { path: '/auth/callback', element: <AuthCallback /> },
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <Navigate to="/today" replace /> },
      { path: 'today', element: <TodayPage /> },
      {
        path: 'coach',
        element: (
          <RouteSuspense>
            <CoachPage />
          </RouteSuspense>
        ),
      },
      {
        path: 'stats',
        element: (
          <RouteSuspense>
            <StatsPage />
          </RouteSuspense>
        ),
      },
      {
        path: 'journal',
        element: (
          <RouteSuspense>
            <JournalPage />
          </RouteSuspense>
        ),
      },
      { path: 'settings', element: <SettingsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
