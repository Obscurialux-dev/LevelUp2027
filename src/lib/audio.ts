/**
 * WebAudio sound effects — the MVP's Tone.js cues re-created with plain
 * oscillators (no Tone.js; DECISIONS D-24). The AudioContext is created and
 * resumed lazily on the first user gesture (every playSound call happens
 * inside a click/tap handler).
 */

export type SoundType = 'complete' | 'levelup' | 'tap' | 'skip' | 'undo'

const NOTE_HZ = {
  C5: 523.25,
  E5: 659.25,
  G5: 783.99,
  C6: 1046.5,
  A4: 440,
  E4: 329.63,
} as const

const MASTER_GAIN = 10 ** (-8 / 20) // the MVP synth volume of -8 dB

let context: AudioContext | null = null
let soundEnabled = true

export function setSoundEnabled(enabled: boolean): void {
  soundEnabled = enabled
}

interface Note {
  readonly hz: number
  /** Start offset in seconds after the cue begins. */
  readonly at: number
  /** Length in seconds ("16n" ≈ 0.09 at 120bpm feel; keep the MVP rhythm). */
  readonly dur: number
}

const CUES: Record<SoundType, readonly Note[]> = {
  complete: [
    { hz: NOTE_HZ.C5, at: 0, dur: 0.09 },
    { hz: NOTE_HZ.E5, at: 0.06, dur: 0.09 },
    { hz: NOTE_HZ.G5, at: 0.12, dur: 0.18 },
  ],
  levelup: [
    { hz: NOTE_HZ.C5, at: 0, dur: 0.09 },
    { hz: NOTE_HZ.E5, at: 0.08, dur: 0.09 },
    { hz: NOTE_HZ.G5, at: 0.16, dur: 0.09 },
    { hz: NOTE_HZ.C6, at: 0.24, dur: 0.22 },
  ],
  tap: [{ hz: NOTE_HZ.A4, at: 0, dur: 0.05 }],
  skip: [{ hz: NOTE_HZ.A4, at: 0, dur: 0.05 }],
  undo: [{ hz: NOTE_HZ.E4, at: 0, dur: 0.09 }],
}

function ensureContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const Ctor =
    window.AudioContext ??
    (window as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  if (!context) {
    context = new Ctor()
  }
  if (context.state === 'suspended') {
    void context.resume().catch(() => {})
  }
  return context
}

/** Play a UI cue; a no-op when the sound setting is off or audio is unavailable. */
export function playSound(type: SoundType): void {
  if (!soundEnabled) return
  try {
    const ctx = ensureContext()
    if (!ctx || ctx.state !== 'running') return

    const master = ctx.createGain()
    master.gain.value = MASTER_GAIN
    master.connect(ctx.destination)

    const start = ctx.currentTime
    for (const note of CUES[type]) {
      const oscillator = ctx.createOscillator()
      const gain = ctx.createGain()
      oscillator.type = 'sine'
      oscillator.frequency.value = note.hz
      gain.gain.setValueAtTime(1, start + note.at)
      gain.gain.exponentialRampToValueAtTime(0.001, start + note.at + note.dur)
      oscillator.connect(gain)
      gain.connect(master)
      oscillator.start(start + note.at)
      oscillator.stop(start + note.at + note.dur + 0.02)
    }
  } catch {
    // Audio must never break the interaction (same spirit as the MVP try/catch).
  }
}
