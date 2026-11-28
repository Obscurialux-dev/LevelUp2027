// Theme pre-hydration: apply the stored theme before first paint to avoid a
// flash. Kept as an external file so the CSP can hold script-src 'self'
// (no inline scripts). See docs/ARCHITECTURE.md.
;(() => {
  try {
    const stored = localStorage.getItem('levelup.theme')
    const theme = stored === 'light' || stored === 'dark' ? stored : 'dark'
    document.documentElement.classList.toggle('dark', theme === 'dark')
    document.documentElement.style.colorScheme = theme
  } catch {
    // Storage can be unavailable in private mode; the dark default still applies.
  }
})()
