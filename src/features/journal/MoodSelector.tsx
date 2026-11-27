export interface MoodOption {
  readonly emoji: string
  readonly label: string
}

interface MoodSelectorProps {
  moods: readonly MoodOption[]
  value: string
  onChange: (mood: string) => void
}

/** The 5-mood selector grid from the MVP journal. */
export function MoodSelector({ moods, value, onChange }: MoodSelectorProps) {
  return (
    <div className="grid grid-cols-5 gap-1.5">
      {moods.map((mood) => {
        const active = value === mood.emoji
        return (
          <button
            key={mood.emoji}
            type="button"
            aria-pressed={active}
            aria-label={`${mood.label} ${mood.emoji}`}
            onClick={() => onChange(mood.emoji)}
            className={`flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-xl border p-2 text-lg transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 ${
              active
                ? 'border-indigo-500 bg-indigo-500/15 ring-2 ring-indigo-500/40'
                : 'border-slate-200 dark:border-slate-700'
            }`}
          >
            <span aria-hidden="true">{mood.emoji}</span>
            <span className="text-[10px] font-medium">{mood.label}</span>
          </button>
        )
      })}
    </div>
  )
}
