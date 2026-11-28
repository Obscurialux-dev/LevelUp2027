/**
 * A minimal `levelup2027.v1` payload: one counter habit, one marathon habit,
 * and logs dated today so the check-in state is visible right after import.
 * Date helpers are inlined — e2e code must not import from src/.
 */
function formatDateKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function daysAgo(days: number): string {
  const date = new Date()
  date.setDate(date.getDate() - days)
  return formatDateKey(date)
}

export function legacyFixture(): string {
  return JSON.stringify({
    habits: [
      {
        id: 'h_1700000000000_101',
        name: 'Minum air',
        timeOfDay: 'Pagi',
        reminder: '08:00',
        color: 'blue',
        icon: '💧',
        days: [0, 1, 2, 3, 4, 5, 6],
        target: 8,
        unit: 'gelas',
        createdAt: daysAgo(7),
      },
      {
        id: 'h_1700000000001_102',
        name: 'Lari pagi',
        timeOfDay: 'Pagi',
        reminder: '05:30',
        color: 'emerald',
        icon: '🏃',
        // Everyday so the habit is visible on Today regardless of the run day.
        days: [0, 1, 2, 3, 4, 5, 6],
        target: 1,
        unit: '',
        createdAt: daysAgo(7),
        isMarathonRun: true,
      },
    ],
    logs: {
      [formatDateKey(new Date())]: {
        h_1700000000000_101: 'done',
        h_1700000000001_102: 'done',
      },
    },
    theme: 'dark',
    soundEnabled: true,
    nickname: 'Budi',
    marathonStartDate: '2026-11-30',
  })
}
