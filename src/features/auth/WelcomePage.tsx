import { Link } from 'react-router-dom'
import { id } from '@/locales/id'
import { continueWithoutAccount, useAuthStore } from './sessionStore'

/**
 * First-run screen. Only reachable while the session store says `welcome`
 * (Supabase configured, no session, no "Mulai tanpa akun" choice yet).
 * Local-only is a first-class path — never a dark pattern.
 */
export function WelcomePage() {
  const status = useAuthStore((state) => state.status)

  if (status !== 'welcome') {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="text-xs text-slate-400">{id.auth.brandTitle}</p>
        <Link
          to="/today"
          className="min-h-[44px] rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
        >
          {id.auth.backToToday}
        </Link>
      </div>
    )
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-slate-50 p-6 dark:bg-darkbg">
      <div className="text-center">
        <p className="text-[11px] font-bold tracking-wide text-indigo-600 uppercase dark:text-indigo-400">
          {id.common.appTagline}
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight">{id.auth.welcomeTitle}</h1>
        <p className="mt-2 max-w-xs text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          {id.auth.welcomeBody}
        </p>
      </div>

      <div className="flex w-full max-w-xs flex-col gap-2.5">
        <button
          type="button"
          onClick={continueWithoutAccount}
          className="min-h-[48px] rounded-xl bg-indigo-600 px-4 text-sm font-bold text-white shadow-md shadow-indigo-500/25 transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
        >
          {id.auth.startLocal}
        </button>
        <Link
          to="/auth"
          className="flex min-h-[48px] items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 transition hover:border-indigo-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:border-darkborder dark:bg-darkcard dark:text-slate-200"
        >
          {id.auth.openAuth}
        </Link>
      </div>

      <p className="max-w-xs text-center text-[11px] leading-relaxed text-slate-400">
        {id.auth.brandSubtitle}
      </p>
    </div>
  )
}
