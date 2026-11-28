import { BarChart3, CheckCircle2, Flame, NotebookPen } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { id } from '@/locales/id'

const TABS = [
  { to: '/today', label: id.common.tabToday, Icon: CheckCircle2 },
  { to: '/coach', label: id.common.tabCoach, Icon: Flame },
  { to: '/stats', label: id.common.tabStats, Icon: BarChart3 },
  { to: '/journal', label: id.common.tabJournal, Icon: NotebookPen },
] as const

export function BottomNav() {
  return (
    <nav
      aria-label={id.common.navMain}
      className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md dark:border-darkborder dark:bg-darkcard/95"
    >
      <div className="mx-auto flex w-full max-w-[460px] items-center justify-around px-2 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))]">
        {TABS.map(({ to, label, Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              [
                'flex min-h-12 min-w-16 flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1 text-[11px] transition',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500',
                isActive
                  ? 'font-bold text-indigo-600 dark:text-indigo-400'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white',
              ].join(' ')
            }
          >
            <Icon aria-hidden="true" className="size-5" />
            <span>{label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
