/** Feature-detected haptics (the MVP's navigator.vibrate wrapper). */
export function triggerHaptic(ms = 30): void {
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(ms)
    }
  } catch {
    // Vibration is best-effort only.
  }
}
