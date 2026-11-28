import { create } from 'zustand'
import { getSupabaseClient, hasSupabaseConfig } from '@/lib/supabase'

export type AuthStatus = 'loading' | 'welcome' | 'signed-in' | 'local-only'

export interface AuthUser {
  id: string
  email: string | null
}

interface AuthState {
  status: AuthStatus
  user: AuthUser | null
  setStatus: (status: AuthStatus) => void
  setUser: (user: AuthUser | null) => void
}

const LOCAL_ONLY_FLAG = 'levelup.local-only'

export const useAuthStore = create<AuthState>((set) => ({
  status: 'loading',
  user: null,
  setStatus: (status) => set({ status }),
  setUser: (user) => set({ user }),
}))

function markLocalOnly(): void {
  try {
    localStorage.setItem(LOCAL_ONLY_FLAG, '1')
  } catch {
    // Private mode: the welcome screen may reappear next session.
  }
}

function asUser(sessionUser: { id: string; email?: string | null }): AuthUser {
  return { id: sessionUser.id, email: sessionUser.email ?? null }
}

/**
 * First-run resolution:
 *  - no Supabase env        -> local-only (app must never require an account)
 *  - session exists         -> signed-in
 *  - "Mulai tanpa akun" used-> local-only
 *  - otherwise              -> welcome (the first-run screen)
 * Signing in/out never touches local Dexie data — sync comes in Phase 5.
 */
let initialized = false

export async function initAuthSession(): Promise<void> {
  if (initialized) return
  initialized = true
  const store = useAuthStore.getState()

  if (!hasSupabaseConfig()) {
    store.setStatus('local-only')
    return
  }

  let localOnly = false
  try {
    localOnly = localStorage.getItem(LOCAL_ONLY_FLAG) === '1'
  } catch {
    localOnly = false
  }

  const supabase = getSupabaseClient()
  if (!supabase) {
    store.setStatus('local-only')
    return
  }

  const { data } = await supabase.auth.getSession()
  const session = data.session
  if (session?.user) {
    store.setUser(asUser(session.user))
    store.setStatus('signed-in')
  } else {
    store.setStatus(localOnly ? 'local-only' : 'welcome')
  }

  supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_IN' && session?.user) {
      useAuthStore.getState().setUser(asUser(session.user))
      useAuthStore.getState().setStatus('signed-in')
    } else if (event === 'SIGNED_OUT') {
      useAuthStore.getState().setUser(null)
      // The account is gone or the session ended; stay local, keep all data.
      markLocalOnly()
      useAuthStore.getState().setStatus('local-only')
    }
  })
}

/** Welcome screen "Mulai tanpa akun": remembered, never a blocker. */
export function continueWithoutAccount(): void {
  markLocalOnly()
  useAuthStore.getState().setStatus('local-only')
}

/** Sign out: ends the session, keeps every local byte (Phase 5 syncs later). */
export async function signOutCurrentSession(): Promise<void> {
  const supabase = getSupabaseClient()
  if (supabase) {
    await supabase.auth.signOut()
  }
  // onAuthStateChange(SIGNED_OUT) flips the store; also mark the flag for the
  // no-env path where no listener exists.
  markLocalOnly()
  useAuthStore.getState().setUser(null)
  useAuthStore.getState().setStatus('local-only')
}
