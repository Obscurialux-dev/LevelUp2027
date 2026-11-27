import { create } from 'zustand'

/**
 * Selected date for Today/Journal views, plus the calendar-strip week offset
 * (0 = current week, negative = past weeks — DECISIONS D-21).
 *
 * `selectedDate === null` means "live today": the value follows the device
 * clock, so the app cannot show a stale day after midnight (DECISIONS D-33).
 */
interface DateState {
  selectedDate: string | null
  weekOffset: number
  setSelectedDate: (dateKey: string) => void
  setWeekOffset: (offset: number) => void
  goToday: () => void
}

export const useDateStore = create<DateState>((set) => ({
  selectedDate: null,
  weekOffset: 0,
  setSelectedDate: (dateKey) => set({ selectedDate: dateKey }),
  setWeekOffset: (offset) => set({ weekOffset: offset }),
  goToday: () => set({ selectedDate: null, weekOffset: 0 }),
}))
