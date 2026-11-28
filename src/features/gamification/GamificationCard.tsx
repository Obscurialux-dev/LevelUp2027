import { id } from '@/locales/id'
import { useXpSummary } from './useXpSummary'
import { useLevelUpToast } from './useLevelUpToast'

/**
 * Kartu Status Karakter RPG & XP Bar — ported from the MVP header
 * (avatar, "Lv.N • Rank", "x / 100 XP", gradient bar, quote).
 */
export function GamificationCard() {
  const { xp, rank } = useXpSummary()
  useLevelUpToast(xp.level)

  const currentLevelXp = xp.xp % 100

  return (
    <div className="flex items-center gap-3 rounded-2xl border border-indigo-500/20 bg-linear-to-r from-indigo-600/10 via-purple-600/10 to-pink-600/10 p-2.5 dark:border-indigo-500/20 dark:from-indigo-500/15 dark:via-purple-500/15 dark:to-pink-500/15">
      <div
        aria-hidden="true"
        className="flex size-11 shrink-0 animate-float items-center justify-center rounded-xl bg-linear-to-br from-indigo-500 to-purple-600 text-2xl shadow-md"
      >
        {rank.avatar}
      </div>
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex items-center justify-between gap-2 text-xs font-bold">
          <span className="truncate text-indigo-700 dark:text-indigo-300">
            {id.gamification.levelPrefix}
            {xp.level} • {rank.title}
          </span>
          <span className="shrink-0 font-mono text-[11px] text-slate-500 dark:text-slate-400">
            {currentLevelXp} / 100 {id.gamification.xpPerLevel}
          </span>
        </div>
        <div
          role="progressbar"
          aria-label="XP ke level berikutnya"
          aria-valuenow={currentLevelXp}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
        >
          <div
            className="h-full rounded-full bg-linear-to-r from-indigo-500 via-purple-500 to-pink-500 transition-all duration-500"
            style={{ width: `${currentLevelXp}%` }}
          />
        </div>
        <p className="mt-1 truncate text-[10px] text-slate-500 dark:text-slate-400">
          {id.gamification.quoteWrapper(rank.quote)}
        </p>
      </div>
    </div>
  )
}
