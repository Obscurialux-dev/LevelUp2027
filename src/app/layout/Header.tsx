import { Link } from 'react-router-dom'
import { Moon, Settings, Sun } from 'lucide-react'
import { useTheme } from '@/app/providers/useTheme'

export function Header() {
  const { theme, toggleTheme } = useTheme()
  const isDark = theme === 'dark'

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-slate-50/95 pt-[calc(0.875rem_+_env(safe-area-inset-top))] backdrop-blur-md dark:border-darkborder dark:bg-darkbg/95">
      <div className="mx-auto w-full max-w-[460px] px-4 pb-3">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold tracking-wide text-indigo-600 uppercase dark:text-indigo-400">
              Road to 2027 🚀
            </p>
            <p className="truncate text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
              LevelUp 2027
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <span
              className="hidden items-center gap-1.5 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-2 text-[10px] font-bold text-emerald-700 min-[380px]:flex dark:text-emerald-400"
              title="Data akan disimpan di perangkat ini"
            >
              <span aria-hidden="true" className="size-1.5 rounded-full bg-emerald-500" />
              Mode lokal
            </span>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Ganti ke tema terang' : 'Ganti ke tema gelap'}
              title={isDark ? 'Ganti ke tema terang' : 'Ganti ke tema gelap'}
              className="flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:border-darkborder dark:bg-darkcard dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {isDark ? (
                <Sun aria-hidden="true" className="size-5" />
              ) : (
                <Moon aria-hidden="true" className="size-5" />
              )}
            </button>

            <Link
              to="/settings"
              aria-label="Pengaturan"
              title="Pengaturan"
              className="flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:border-darkborder dark:bg-darkcard dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Settings aria-hidden="true" className="size-5" />
            </Link>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-indigo-500/20 bg-linear-to-r from-indigo-600/10 via-purple-600/10 to-pink-600/10 p-3 dark:from-indigo-500/15 dark:via-purple-500/15 dark:to-pink-500/15">
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-slate-900 dark:text-white">Fondasi siap.</p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
              Shell, navigasi, dan tema sudah aktif. Fitur domain menyusul di Phase 1–2.
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-indigo-500/15 px-2.5 py-1 text-[10px] font-extrabold tracking-wide text-indigo-700 uppercase dark:text-indigo-300">
            Phase 0
          </span>
        </div>
      </div>
    </header>
  )
}
