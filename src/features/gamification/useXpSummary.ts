import { useMemo } from 'react'
import { habitLogsToIndex } from '@/domain/logs'
import { calculateXp } from '@/domain/xp'
import type { XpResult } from '@/domain/xp'
import { getRankForLevel } from '@/domain/ranks'
import type { Rank } from '@/domain/ranks'
import { todayKey } from '@/lib/date'
import { useAllLogs, useHabits } from '@/data/hooks'

export interface XpSummary {
  xp: XpResult
  rank: Rank
}

/**
 * Live XP/level derived from the same domain functions the MVP used
 * (recalculateXPAndLevel): 10 per done log + 25 per perfect day. Archived
 * habits still count; soft-deleted ones do not.
 */
export function useXpSummary(): XpSummary {
  const habits = useHabits()
  const logs = useAllLogs()

  return useMemo(() => {
    const logIndex = habitLogsToIndex(logs)
    const xp = calculateXp(habits, logIndex, todayKey())
    return { xp, rank: getRankForLevel(xp.level) }
  }, [habits, logs])
}
