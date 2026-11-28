import { useEffect, useRef } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { setSoundEnabled } from '@/lib/audio'
import { useToast } from '@/components/ui/toast-context'
import { useProfile } from '@/data/hooks'
import { id } from '@/locales/id'

const OFFLINE_READY_FLAG = 'levelup.offline-ready'

/**
 * Prompt-based service worker lifecycle (registerType: 'prompt').
 * - New SW waiting  -> sticky toast "Versi baru tersedia — Muat ulang".
 *   Reloading is user-initiated only; nothing auto-reloads while a sheet or
 *   the journal holds unsaved input (the toast simply stays until clicked).
 * - First install   -> one-time "Siap dipakai offline" toast (remembered).
 * Also keeps the audio lib in sync with the profile sound setting.
 */
export function usePwaUpdate(): void {
  const { showToast } = useToast()
  const profile = useProfile()
  const offlineReadyShown = useRef(
    typeof localStorage !== 'undefined' && localStorage.getItem(OFFLINE_READY_FLAG) === '1',
  )
  const updaterRef = useRef<(reloadPage?: boolean) => Promise<void>>(async () => {})

  useEffect(() => {
    setSoundEnabled(profile?.soundEnabled ?? true)
  }, [profile?.soundEnabled])

  const { updateServiceWorker } = useRegisterSW({
    onNeedRefresh() {
      showToast(id.pwa.updateToast, 'info', {
        action: { label: id.pwa.reloadButton, onClick: () => void updaterRef.current(true) },
      })
    },
    onOfflineReady() {
      if (offlineReadyShown.current) return
      offlineReadyShown.current = true
      try {
        localStorage.setItem(OFFLINE_READY_FLAG, '1')
      } catch {
        // Private mode: show the toast every session instead of failing.
      }
      showToast(id.pwa.offlineReadyToast, 'success')
    },
    onRegisterError(error: unknown) {
      console.warn('Service worker registration failed:', error)
    },
  })

  updaterRef.current = updateServiceWorker
}
