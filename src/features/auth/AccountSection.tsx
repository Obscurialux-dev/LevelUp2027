import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getSupabaseClient } from '@/lib/supabase'
import { useToast } from '@/components/ui/toast-context'
import { id } from '@/locales/id'
import { signOutCurrentSession, useAuthStore } from './sessionStore'

/** Settings account block: state, sign out, and cloud account deletion. */
export function AccountSection() {
  const status = useAuthStore((state) => state.status)
  const user = useAuthStore((state) => state.user)
  const { showToast } = useToast()
  const [deleteArmed, setDeleteArmed] = useState(false)

  if (status === 'loading') return null

  if (status !== 'signed-in') {
    // Local-only: a soft prompt, never a blocker (data stays on the device).
    return (
      <div className="space-y-2 rounded-2xl border border-indigo-500/20 bg-indigo-500/10 p-3">
        <p className="text-xs font-bold">{id.auth.accountTitle}</p>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">{id.auth.accountLocal}</p>
        <div className="rounded-xl border border-sky-500/25 bg-sky-500/10 p-3">
          <p className="text-xs font-bold text-sky-700 dark:text-sky-300">
            {id.auth.accountPromptTitle}
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
            {id.auth.accountPromptBody}
          </p>
          <Link
            to="/auth"
            className="mt-2 inline-flex min-h-[44px] items-center rounded-xl bg-indigo-600 px-4 text-xs font-bold text-white transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
          >
            {id.auth.accountPromptButton}
          </Link>
        </div>
      </div>
    )
  }

  const deleteAccount = async () => {
    if (!deleteArmed) {
      setDeleteArmed(true) // two-step confirm
      return
    }
    const supabase = getSupabaseClient()
    if (!supabase) return
    const { error } = await supabase.rpc('delete_user')
    if (error) {
      showToast(id.auth.deleteAccountFailedToast, 'warn')
      setDeleteArmed(false)
      return
    }
    await signOutCurrentSession()
    showToast(id.auth.deleteAccountDoneToast)
  }

  const signOut = async () => {
    await signOutCurrentSession()
    showToast(id.auth.signOutToast, 'success')
  }

  return (
    <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3 dark:border-darkborder dark:bg-darkcard">
      <p className="text-xs font-bold">{id.auth.accountTitle}</p>
      <p className="truncate text-[11px] text-emerald-600 dark:text-emerald-400">
        {id.auth.accountSignedIn(user?.email ?? user?.id ?? '')}
      </p>
      <button
        type="button"
        onClick={() => void signOut()}
        className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-bold text-slate-600 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
      >
        {id.auth.signOut}
      </button>
      <div>
        <button
          type="button"
          onClick={() => void deleteAccount()}
          className="min-h-[44px] w-full rounded-xl border border-rose-500/30 bg-rose-500/10 py-2.5 text-xs font-bold text-rose-600 transition hover:bg-rose-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500 dark:text-rose-400"
        >
          {deleteArmed ? id.auth.deleteAccountArmed : id.auth.deleteAccount}
        </button>
        {deleteArmed && (
          <p role="note" className="mt-1.5 text-[11px] font-bold text-rose-600 dark:text-rose-400">
            {id.auth.deleteAccountArmed}
          </p>
        )}
      </div>
    </div>
  )
}
