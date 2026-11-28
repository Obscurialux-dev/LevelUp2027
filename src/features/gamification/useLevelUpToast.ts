import { useEffect, useRef } from 'react'
import { useToast } from '@/components/ui/toast-context'
import { playSound, setSoundEnabled } from '@/lib/audio'
import { triggerHaptic } from '@/lib/haptics'
import { useProfile } from '@/data/hooks'
import { id } from '@/locales/id'

/**
 * Watches the derived level and fires the MVP level-up celebration exactly
 * once per increase: sound + haptic + the 'Naik level!' toast.
 */
export function useLevelUpToast(level: number | undefined): void {
  const { showToast } = useToast()
  const profile = useProfile()
  const previousLevel = useRef<number | null>(null)

  useEffect(() => {
    setSoundEnabled(profile?.soundEnabled ?? true)
  }, [profile?.soundEnabled])

  useEffect(() => {
    if (level === undefined) return
    const before = previousLevel.current
    previousLevel.current = level
    if (before !== null && level > before) {
      playSound('levelup')
      triggerHaptic(90)
      showToast(id.gamification.levelUpToast(level), 'levelup')
    }
  }, [level, showToast])
}
