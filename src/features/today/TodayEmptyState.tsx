import { Plus } from 'lucide-react'
import { id } from '@/locales/id'
import { useApplyResetPack } from './useApplyResetPack'

interface TodayEmptyStateProps {
  onCreate: () => void
}

/** MVP empty state: "Mulai Lembaran Baru 2027" + reset pack. */
export function TodayEmptyState({ onCreate }: TodayEmptyStateProps) {
  const applyResetPack = useApplyResetPack()

  return (
    <div className="space-y-3 rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-9 text-center dark:border-slate-700 dark:bg-darkcard">
      <div
        aria-hidden="true"
        className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-indigo-500/10 text-3xl text-indigo-500"
      >
        🎯
      </div>
      <div>
        <h3 className="text-base font-extrabold">{id.today.emptyTitle}</h3>
        <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          {id.today.emptyBody}
        </p>
      </div>
      <div className="flex flex-col justify-center gap-2.5 pt-2 sm:flex-row">
        <button
          type="button"
          onClick={onCreate}
          className="min-h-[44px] rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-500/25 transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
        >
          {id.today.emptyCreate}
        </button>
        <button
          type="button"
          onClick={() => void applyResetPack()}
          className="min-h-[44px] rounded-xl border border-emerald-500/30 bg-emerald-600/15 px-4 py-2.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-600/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 dark:text-emerald-300"
        >
          {id.today.emptyResetPack}
        </button>
      </div>
    </div>
  )
}

export function TodayFab({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={id.today.fabAria}
      className="fixed right-5 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-40 flex size-14 items-center justify-center rounded-2xl bg-linear-to-tr from-indigo-600 to-purple-600 text-white shadow-xl shadow-indigo-600/30 transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 active:scale-95 md:right-[calc(50%-210px)]"
    >
      <Plus aria-hidden="true" className="size-7" />
    </button>
  )
}
