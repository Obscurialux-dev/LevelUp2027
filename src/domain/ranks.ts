import { RANKS } from './data/ranks'

export type Rank = (typeof RANKS)[number]

/** Ranks are selected by the highest `minLv` that the current level reaches. */
export function getRankForLevel(level: number): Rank {
  const safeLevel = Number.isFinite(level) ? Math.max(1, Math.floor(level)) : 1
  let current: Rank = RANKS[0]
  for (const rank of RANKS) {
    if (safeLevel >= rank.minLv) current = rank
  }
  return current
}

export function getNextRank(level: number): Rank | null {
  const safeLevel = Number.isFinite(level) ? Math.max(1, Math.floor(level)) : 1
  return RANKS.find((rank) => rank.minLv > safeLevel) ?? null
}

export { RANKS }
