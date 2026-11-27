import { Navigate } from 'react-router-dom'
import type { RouteObject } from 'react-router-dom'
import { AppShell } from './layout/AppShell'
import { CoachPage } from '@/features/coach/CoachPage'
import { JournalPage } from '@/features/journal/JournalPage'
import { NotFoundPage } from '@/features/not-found/NotFoundPage'
import { SettingsPage } from '@/features/settings/SettingsPage'
import { StatsPage } from '@/features/stats/StatsPage'
import { TodayPage } from '@/features/today/TodayPage'

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <Navigate to="/today" replace /> },
      { path: 'today', element: <TodayPage /> },
      { path: 'coach', element: <CoachPage /> },
      { path: 'stats', element: <StatsPage /> },
      { path: 'journal', element: <JournalPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
