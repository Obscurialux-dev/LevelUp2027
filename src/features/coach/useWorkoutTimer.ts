import { useEffect, useRef, useState } from 'react'
import { playSound } from '@/lib/audio'
import { triggerHaptic } from '@/lib/haptics'
import { useToast } from '@/components/ui/toast-context'
import { id } from '@/locales/id'

const TICK_MS = 250

export type TimerState = 'idle' | 'running' | 'paused'

/**
 * Wall-clock workout timer (DECISIONS D-29): the deadline timestamp is stored
 * and remaining time is derived from the clock, so background throttling never
 * makes the count drift — unlike the MVP's decrementing setInterval.
 */
export function useWorkoutTimer(durationSec = 45) {
  const { showToast } = useToast()
  const [remaining, setRemaining] = useState(durationSec)
  const [running, setRunning] = useState(false)
  const deadlineRef = useRef<number | null>(null)
  const remainingRef = useRef(durationSec)

  useEffect(() => {
    if (!running) return
    const interval = window.setInterval(() => {
      if (deadlineRef.current === null) return
      const left = Math.max(0, Math.ceil((deadlineRef.current - Date.now()) / 1000))
      remainingRef.current = left
      setRemaining(left)
      if (left <= 0) {
        setRunning(false)
        deadlineRef.current = null
        remainingRef.current = durationSec
        setRemaining(durationSec)
        playSound('levelup')
        triggerHaptic(80)
        showToast(id.coach.timerDoneToast)
      }
    }, TICK_MS)
    return () => window.clearInterval(interval)
  }, [running, durationSec, showToast])

  const start = () => {
    deadlineRef.current = Date.now() + remainingRef.current * 1000
    setRunning(true)
    playSound('skip')
  }

  const pause = () => {
    if (deadlineRef.current !== null) {
      remainingRef.current = Math.max(0, Math.ceil((deadlineRef.current - Date.now()) / 1000))
    }
    deadlineRef.current = null
    setRunning(false)
  }

  const reset = () => {
    deadlineRef.current = null
    remainingRef.current = durationSec
    setRemaining(durationSec)
    setRunning(false)
  }

  const toggle = () => (running ? pause() : start())

  const minutes = String(Math.floor(remaining / 60)).padStart(2, '0')
  const seconds = String(remaining % 60).padStart(2, '0')

  return {
    display: `${minutes}:${seconds}`,
    running,
    state: (running ? 'running' : remaining === durationSec ? 'idle' : 'paused') as TimerState,
    toggle,
    reset,
  }
}
