import { useEffect, useState } from 'react'
import { Share, X } from 'lucide-react'
import { id } from '@/locales/id'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const IOS_DISMISS_FLAG = 'levelup.ios-install-dismissed'

function isIosSafari(): boolean {
  const ua = navigator.userAgent
  const isIpodIphoneIpad = /iphone|ipad|ipod/i.test(ua)
  const isIpadOS13 = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1
  return (isIpodIphoneIpad || isIpadOS13) && /safari/i.test(ua) && !/crios|fxios|edgios/i.test(ua)
}

function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    // iOS Safari exposes navigator.standalone when launched from the home screen.
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

/** Settings section: Android/desktop install prompt + iOS manual steps (D-34 area). */
export function PwaInstall() {
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null)
  const [installed, setInstalled] = useState<boolean>(() => isStandalone())
  const [iosDismissed, setIosDismissed] = useState<boolean>(
    () => localStorage.getItem(IOS_DISMISS_FLAG) === '1',
  )
  const [ios] = useState<boolean>(() => isIosSafari())

  useEffect(() => {
    const onPromptAvailable = (event: Event) => {
      event.preventDefault()
      setInstallEvent(event as BeforeInstallPromptEvent)
    }
    const onInstalled = () => {
      setInstalled(true)
      setInstallEvent(null)
    }
    window.addEventListener('beforeinstallprompt', onPromptAvailable)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPromptAvailable)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (installed) return null

  const dismissIos = () => {
    setIosDismissed(true)
    try {
      localStorage.setItem(IOS_DISMISS_FLAG, '1')
    } catch {
      // Dismissal is best-effort; the card can reappear in private mode.
    }
  }

  if (installEvent) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-indigo-500/20 bg-indigo-500/10 p-3">
        <div>
          <p className="text-xs font-bold">{id.pwa.installTitle}</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">{id.pwa.installSubtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            void installEvent.prompt()
            setInstallEvent(null)
          }}
          className="min-h-[44px] shrink-0 rounded-xl bg-indigo-600 px-4 text-xs font-bold text-white transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
        >
          {id.pwa.installButton}
        </button>
      </div>
    )
  }

  if (ios && !iosDismissed) {
    return (
      <div className="flex items-start justify-between gap-2 rounded-2xl border border-sky-500/25 bg-sky-500/10 p-3">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-xs font-bold text-sky-700 dark:text-sky-300">
            <Share aria-hidden="true" className="size-3.5" />
            {id.pwa.iosTitle}
          </p>
          <p className="mt-1 text-[11px] leading-relaxed whitespace-pre-line text-slate-600 dark:text-slate-300">
            {id.pwa.iosSteps}
          </p>
        </div>
        <button
          type="button"
          onClick={dismissIos}
          aria-label={id.pwa.iosDismiss}
          className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:hover:bg-white/5"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </div>
    )
  }

  return null
}
