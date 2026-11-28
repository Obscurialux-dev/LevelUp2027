import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Moon, Settings, Sun } from 'lucide-react'
import { useTheme } from '@/app/providers/useTheme'
import { useProfile } from '@/data/hooks'
import { id } from '@/locales/id'
import { GamificationCard } from '@/features/gamification/GamificationCard'
import { WeeklyCalendar } from '@/features/today/WeeklyCalendar'
import { useOnline } from '@/features/pwa/useOnline'

function greetingForHour(hour: number, nickname: string): string {
  const nick = nickname ? `, ${nickname}` : ''
  if (hour >= 11 && hour < 15) return `${id.header.greetingSiang}${nick}!`
  if (hour >= 15 && hour < 18) return `${id.header.greetingSore}${nick}!`
  if (hour >= 18) return `${id.header.greetingMalam}${nick}!`
  return `${id.header.greetingPagi}${nick}!`
}

export function Header() {
  const { theme, toggleTheme } = useTheme()
  const profile = useProfile()
  const online = useOnline()
  const isDark = theme === 'dark'

  const greeting = useMemo(
    () =>
      profile
        ? greetingForHour(new Date().getHours(), profile.nickname)
        : id.header.greetingFallback,
    [profile],
  )

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-slate-50/95 pt-[calc(0.875rem_+_env(safe-area-inset-top))] pb-3 backdrop-blur-md dark:border-darkborder dark:bg-darkbg/95">
      <div className="mx-auto w-full max-w-[460px] px-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-bold tracking-wide text-indigo-600 uppercase dark:text-indigo-400">
              {id.common.appTagline}
            </p>
            <h1 className="truncate text-base font-extrabold tracking-tight sm:text-lg">
              {greeting}
            </h1>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {!online && (
              <span
                className="flex items-center gap-1.5 rounded-xl border border-amber-500/25 bg-amber-500/10 px-2.5 py-2 text-[10px] font-bold text-amber-700 dark:text-amber-400"
                title={id.pwa.offlinePill}
              >
                <span aria-hidden="true" className="size-1.5 rounded-full bg-amber-500" />
                {id.pwa.offlinePill}
              </span>
            )}
            <span
              className="flex items-center gap-1.5 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-2 text-[10px] font-bold text-emerald-700 dark:text-emerald-400"
              title={id.header.storageBadgeTitle}
            >
              <span aria-hidden="true" className="size-1.5 rounded-full bg-emerald-500" />
              {id.header.storageBadge}
            </span>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? id.common.themeToLight : id.common.themeToDark}
              title={isDark ? id.common.themeToLight : id.common.themeToDark}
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
              aria-label={id.common.settings}
              title={id.common.settings}
              className="flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:border-darkborder dark:bg-darkcard dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Settings aria-hidden="true" className="size-5" />
            </Link>
          </div>
        </div>

        <GamificationCard />
        <div className="mt-3">
          <WeeklyCalendar />
        </div>
      </div>
    </header>
  )
}
