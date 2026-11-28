import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { getSupabaseClient, hasSupabaseConfig } from '@/lib/supabase'
import { playSound } from '@/lib/audio'
import { useToast } from '@/components/ui/toast-context'
import { id } from '@/locales/id'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Masuk / Daftar: Google OAuth + email magic link (OTP). */
export function AuthScreen() {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const configured = hasSupabaseConfig()
  const supabase = getSupabaseClient()

  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)

  const signInWithGoogle = async () => {
    if (!supabase) return
    setBusy(true)
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    })
    setBusy(false)
    if (error) {
      showToast(id.auth.oauthFailedToast, 'warn')
    }
  }

  const sendMagicLink = async () => {
    if (!supabase) return
    if (!EMAIL_PATTERN.test(email)) {
      showToast(id.auth.invalidEmailToast, 'warn')
      return
    }
    setBusy(true)
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    })
    setBusy(false)
    if (error) {
      showToast(error.message, 'warn')
      return
    }
    playSound('complete')
    showToast(id.auth.linkSentToast, 'success')
  }

  return (
    <div className="min-h-dvh bg-slate-50 dark:bg-darkbg">
      <div className="mx-auto w-full max-w-[460px] px-4 py-6">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label={id.auth.backToWelcome}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-xs font-bold text-indigo-600 hover:bg-indigo-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:text-indigo-400"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          {id.auth.backToWelcome}
        </button>

        <div className="mt-4 space-y-5">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight">{id.auth.authTitle}</h1>
            <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              {id.auth.authSubtitle}
            </p>
          </div>

          {!configured || !supabase ? (
            <p
              role="note"
              className="rounded-2xl border border-amber-500/25 bg-amber-500/10 p-3 text-xs font-bold text-amber-700 dark:text-amber-400"
            >
              {id.auth.authUnavailable}
            </p>
          ) : (
            <>
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                disabled={busy}
                className="flex min-h-[48px] w-full items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 transition hover:border-indigo-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 disabled:opacity-50 dark:border-darkborder dark:bg-darkcard dark:text-slate-200"
              >
                <span aria-hidden="true" className="text-base">
                  G
                </span>
                {id.auth.googleButton}
              </button>

              <div className="space-y-1.5">
                <label htmlFor="auth-email" className="block text-xs font-bold">
                  {id.auth.emailLabel}
                </label>
                <input
                  id="auth-email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder={id.auth.emailPlaceholder}
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900"
                />
                <button
                  type="button"
                  onClick={() => void sendMagicLink()}
                  disabled={busy}
                  className="min-h-[48px] w-full rounded-xl bg-indigo-600 px-4 text-sm font-bold text-white shadow-md shadow-indigo-500/25 transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 disabled:opacity-50"
                >
                  {id.auth.sendLinkButton}
                </button>
              </div>
            </>
          )}

          <Link
            to="/today"
            className="inline-flex min-h-11 items-center text-xs font-bold text-indigo-600 hover:bg-indigo-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:text-indigo-400"
          >
            {id.auth.backToToday}
          </Link>
        </div>
      </div>
    </div>
  )
}
