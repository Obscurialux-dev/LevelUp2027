import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from './sessionStore'
import { id } from '@/locales/id'

/**
 * OAuth / magic-link landing route. supabase-js (detectSessionInUrl) turns the
 * URL hash into a session and fires SIGNED_IN; this screen just waits and
 * routes onward.
 */
export function AuthCallback() {
  const navigate = useNavigate()
  const status = useAuthStore((state) => state.status)

  useEffect(() => {
    if (status === 'signed-in') {
      navigate('/today', { replace: true })
    }
  }, [status, navigate])

  return (
    <div
      role="status"
      className="flex min-h-dvh flex-col items-center justify-center gap-3 text-center"
    >
      <p className="text-2xl" aria-hidden="true">
        ⏳
      </p>
      <p className="text-sm font-bold">{id.auth.processingTitle}</p>
    </div>
  )
}
