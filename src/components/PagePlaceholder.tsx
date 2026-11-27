import type { ReactNode } from 'react'

interface PagePlaceholderProps {
  eyebrow: string
  title: string
  description: string
  phase: string
  bullets: readonly string[]
  icon: ReactNode
}

export function PagePlaceholder({
  eyebrow,
  title,
  description,
  phase,
  bullets,
  icon,
}: PagePlaceholderProps) {
  return (
    <section className="space-y-4">
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-darkborder dark:bg-darkcard">
        <div className="flex items-start gap-3">
          <div
            aria-hidden="true"
            className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
          >
            {icon}
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-bold tracking-[0.16em] text-indigo-600 uppercase dark:text-indigo-400">
              {eyebrow}
            </p>
            <h1 className="mt-1 text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {title}
            </h1>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {description}
        </p>

        <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-3.5 dark:border-slate-700 dark:bg-slate-900/40">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] font-extrabold tracking-wider text-slate-500 uppercase dark:text-slate-400">
              Rencana fitur
            </p>
            <span className="rounded-full bg-indigo-500/15 px-2 py-0.5 text-[10px] font-extrabold text-indigo-700 dark:text-indigo-300">
              {phase}
            </span>
          </div>
          <ul className="mt-2.5 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
            {bullets.map((bullet) => (
              <li key={bullet} className="flex gap-2">
                <span aria-hidden="true" className="text-indigo-500">
                  •
                </span>
                <span>{bullet}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <p className="px-1 text-center text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
        Phase 0 hanya memasang shell. Data belum ditulis, jadi belum ada yang bisa hilang.
      </p>
    </section>
  )
}
