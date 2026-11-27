import { useEffect, useRef } from 'react'
import { useToast } from '@/components/ui/toast-context'
import { id } from '@/locales/id'

/**
 * Watches the derived level and fires the MVP level-up celebration exactly
 * once per increase (playSound('levelup') + haptic land in lib/audio.ts).
 */
export function useLevelUpToast(level: number | undefined): void {
  const { showToast } = useToast()
  const previousLevel = useRef<number | null>(null)

  useEffect(() => {
    if (level === undefined) return
    const before = previousLevel.current
    previousLevel.current = level
    if (before !== null && level > before) {
      showToast(id.gamification.levelUpToast(level), 'levelup')
    }
  }, [level, showToast])
}
