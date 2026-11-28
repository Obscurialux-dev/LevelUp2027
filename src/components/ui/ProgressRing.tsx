interface ProgressRingProps {
  /** 0–100. */
  percent: number
  label?: string
  size?: number
}

const RADIUS = 32
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

/** The MVP's circular daily progress ring (r=32, stroke 7, rounded caps). */
export function ProgressRing({ percent, label, size = 80 }: ProgressRingProps) {
  const safePercent = Math.max(0, Math.min(100, Math.round(percent)))
  const offset = CIRCUMFERENCE - (safePercent / 100) * CIRCUMFERENCE

  return (
    <div
      className="relative flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 80 80" className="size-20 -rotate-90" aria-hidden="true">
        <circle
          className="stroke-current text-slate-200 dark:text-slate-800"
          strokeWidth={7}
          cx={40}
          cy={40}
          r={RADIUS}
          fill="transparent"
        />
        <circle
          className="stroke-current text-indigo-600 transition-all duration-500 dark:text-indigo-500"
          strokeWidth={7}
          strokeLinecap="round"
          cx={40}
          cy={40}
          r={RADIUS}
          fill="transparent"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={offset}
        />
      </svg>
      <span aria-hidden={label === undefined} className="absolute font-mono text-sm font-extrabold">
        {label ?? `${safePercent}%`}
      </span>
    </div>
  )
}
