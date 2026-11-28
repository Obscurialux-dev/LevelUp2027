import { createContext, useContext } from 'react'

export type ToastType = 'info' | 'success' | 'levelup' | 'warn'

export interface ToastAction {
  label: string
  onClick: () => void
}

export interface ToastOptions {
  /** Rendered as a button; makes the toast stay until dismissed by the user. */
  action?: ToastAction
}

export interface ToastItem {
  id: number
  message: string
  type: ToastType
  action?: ToastAction
}

export interface ToastContextValue {
  showToast: (message: string, type?: ToastType, options?: ToastOptions) => void
}

export const ToastContext = createContext<ToastContextValue | null>(null)

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useToast must be used inside <ToastProvider>')
  }
  return context
}
