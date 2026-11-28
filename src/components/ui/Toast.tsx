import { useCallback, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ToastContext } from './toast-context'
import type { ToastItem, ToastOptions, ToastType } from './toast-context'

const VISIBLE_MS = 2600

const BG_CLASS: Record<ToastType, string> = {
  success: 'bg-emerald-600 text-white',
  levelup: 'bg-linear-to-r from-amber-500 to-orange-600 text-white font-bold',
  warn: 'bg-rose-600 text-white',
  info: 'bg-slate-800 text-white dark:bg-slate-100 dark:text-slate-900',
}

/** Ported from the MVP showToast(): stacked, auto-dismissing notices. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const nextId = useRef(1)

  const showToast = useCallback(
    (message: string, type: ToastType = 'info', options: ToastOptions = {}) => {
      const toastId = nextId.current
      nextId.current += 1
      const item: ToastItem = {
        id: toastId,
        message,
        type,
        ...(options.action ? { action: options.action } : {}),
      }
      setToasts((current) => [...current.slice(-3), item])
      // Toasts with an action stay until the user acts on them.
      if (!options.action) {
        window.setTimeout(() => {
          setToasts((current) => current.filter((toast) => toast.id !== toastId))
        }, VISIBLE_MS)
      }
    },
    [],
  )

  const dismiss = useCallback((toastId: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== toastId))
  }, [])

  const value = useMemo(() => ({ showToast }), [showToast])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed inset-x-0 top-3 z-50 mx-auto flex w-full max-w-[460px] flex-col items-center gap-1.5 px-4"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className={`${BG_CLASS[toast.type]} flex w-full max-w-[420px] animate-pop items-center justify-center gap-3 rounded-xl px-4 py-2.5 text-center text-xs font-semibold shadow-lg transition-all duration-300`}
          >
            <span className="min-w-0 flex-1">{toast.message}</span>
            {toast.action && (
              <button
                type="button"
                onClick={() => {
                  dismiss(toast.id)
                  toast.action?.onClick()
                }}
                className="shrink-0 rounded-lg bg-white/20 px-2.5 py-1.5 text-xs font-bold underline-offset-2 hover:bg-white/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                {toast.action.label}
              </button>
            )}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
