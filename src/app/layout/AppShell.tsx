import { useEffect } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import { id } from '@/locales/id'
import { BottomNav } from './BottomNav'
import { Header } from './Header'
import { ToastProvider } from '@/components/ui/Toast'
import { ensureProfile } from '@/data/repositories'
import { usePwaUpdate } from '@/features/pwa/usePwaUpdate'
import { initAuthSession, useAuthStore } from '@/features/auth/sessionStore'

export function AppShell() {
  return (
    <ToastProvider>
      <AppShellLayout />
    </ToastProvider>
  )
}

function AppShellLayout() {
  const navigate = useNavigate()
  const authStatus = useAuthStore((state) => state.status)

  useEffect(() => {
    // Idempotent profile bootstrap (DECISIONS D-02): preferences always exist.
    void ensureProfile()
    void initAuthSession()
  }, [])

  useEffect(() => {
    // First run with auth configured and no choice made yet: show Welcome.
    if (authStatus === 'welcome') navigate('/welcome')
  }, [authStatus, navigate])

  // Update/offline-ready toasts; must live inside ToastProvider.
  usePwaUpdate()

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900 transition-colors duration-300 dark:bg-darkbg dark:text-slate-100">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-xl focus:bg-indigo-600 focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-white"
      >
        {id.common.skipToContent}
      </a>

      <div className="relative mx-auto flex min-h-dvh w-full max-w-[460px] flex-col">
        <Header />
        <main id="main-content" tabIndex={-1} className="flex-1 px-4 pt-4 pb-28 focus:outline-none">
          <Outlet />
        </main>
        <BottomNav />
      </div>
    </div>
  )
}
