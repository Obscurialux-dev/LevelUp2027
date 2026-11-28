import { create } from 'zustand'

interface CoachState {
  /** null = follow the computed current week (MVP selectedCoachWeek). */
  selectedCoachWeek: number | null
  selectWeek: (week: number) => void
}

export const useCoachStore = create<CoachState>((set) => ({
  selectedCoachWeek: null,
  selectWeek: (week) =>
    set({ selectedCoachWeek: Math.max(1, Math.min(24, Math.floor(week) || 1)) }),
}))
