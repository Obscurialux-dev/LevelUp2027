import { useEffect, useState } from 'react'
import { todayKey } from '@/lib/date'
import type { DateKey } from '@/lib/date'

/**
 * The device's "today", refreshed on visibility change and shortly after local
 * midnight, so the UI cannot keep a stale day while the app stays open
 * (DECISIONS D-33). Live-today is represented by `selectedDate === null` in
 * the date store, so rollover is automatic.
 */
export function useTodayKey(): DateKey {
  const [today, setToday] = useState<DateKey>(() => todayKey())

  useEffect(() => {
    const refresh = () => setToday(todayKey())

    const onVisibility = () => {
      if (document.visibilityState === 'visible') refresh()
    }

    let midnightTimer = 0
    const scheduleMidnight = () => {
      const now = new Date()
      const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 200)
      midnightTimer = window.setTimeout(() => {
        refresh()
        scheduleMidnight()
      }, next.getTime() - now.getTime())
    }
    scheduleMidnight()

    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      window.clearTimeout(midnightTimer)
    }
  }, [])

  return today
}
