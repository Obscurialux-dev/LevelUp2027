import { Drawer } from 'vaul'
import type { ReactNode } from 'react'
import { X } from 'lucide-react'
import { id } from '@/locales/id'

interface SheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  subtitle?: string
  children: ReactNode
}

/**
 * Bottom sheet on mobile, centered dialog on wider screens — the MVP modal
 * shell via vaul (Radix Dialog underneath provides the focus trap, Esc to
 * close, aria-modal and scroll lock).
 */
export function Sheet({ open, onOpenChange, title, subtitle, children }: SheetProps) {
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" />
        <Drawer.Content className="fixed inset-x-0 bottom-0 z-50 flex items-end justify-center outline-none sm:items-center sm:p-4">
          <div className="max-h-[92vh] w-full max-w-[460px] animate-pop space-y-4 overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-5 sm:rounded-3xl dark:border-darkborder dark:bg-darkcard">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <Drawer.Title className="text-base font-extrabold">{title}</Drawer.Title>
                {subtitle && (
                  <Drawer.Description className="text-xs text-slate-500 dark:text-slate-400">
                    {subtitle}
                  </Drawer.Description>
                )}
              </div>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                aria-label={id.common.closeSheet}
                className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl bg-slate-100 font-bold text-slate-500 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:bg-slate-800 dark:hover:text-white"
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            </div>
            {children}
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  )
}
