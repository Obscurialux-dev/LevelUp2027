import { useEffect, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useProfile } from '@/data/hooks'
import { clearAllData, ensureProfile, updateProfile } from '@/data/repositories'
import { useTheme } from '@/app/providers/useTheme'
import { playSound } from '@/lib/audio'
import { useToast } from '@/components/ui/toast-context'
import { useApplyResetPack } from '@/features/today/useApplyResetPack'
import { PwaInstall } from '@/features/pwa/PwaInstall'
import { AccountSection } from '@/features/auth/AccountSection'
import { id } from '@/locales/id'
import { SettingsDataSection } from './SettingsDataSection'

/** TAB Pengaturan — MVP preferences plus the D-27 data section. */
export function SettingsPage() {
  const profile = useProfile()
  const { theme, toggleTheme } = useTheme()
  const { showToast } = useToast()
  const applyResetPack = useApplyResetPack()

  const [nickname, setNickname] = useState('')
  const [resetArmed, setResetArmed] = useState(false)

  useEffect(() => {
    if (profile) setNickname(profile.nickname)
  }, [profile, profile?.nickname])

  const chooseTheme = (target: 'dark' | 'light') => {
    if (theme !== target) toggleTheme()
  }

  const changeStartDate = async (value: string) => {
    if (!value) return
    await updateProfile({ marathonStartDate: value })
    showToast(id.coach.startSetToast(value))
  }

  const saveNickname = async () => {
    await updateProfile({ nickname: nickname.trim().slice(0, 25) })
    showToast(id.settings.nicknameSavedToast, 'success')
  }

  const toggleSound = async () => {
    if (!profile) return
    await updateProfile({ soundEnabled: !profile.soundEnabled })
  }

  const resetAll = async () => {
    if (!resetArmed) {
      setResetArmed(true) // two-step confirm, like the MVP
      return
    }
    // Keep only explicit preferences (DECISIONS D-26): theme + sound survive.
    const kept = { theme: profile?.theme ?? 'dark', soundEnabled: profile?.soundEnabled ?? true }
    await clearAllData()
    await ensureProfile()
    await updateProfile({ theme: kept.theme, soundEnabled: kept.soundEnabled })
    setResetArmed(false)
    playSound('undo')
    showToast(id.settings.resetDoneToast)
  }

  return (
    <div className="space-y-4">
      <Link
        to="/today"
        className="inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-xs font-bold text-indigo-600 hover:bg-indigo-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:text-indigo-400"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Kembali ke Hari Ini
      </Link>

      <h2 className="text-lg font-extrabold">{id.settings.title}</h2>

      <div className="space-y-1.5 rounded-2xl border border-slate-200 bg-white p-4 dark:border-darkborder dark:bg-darkcard">
        <label htmlFor="nickname-input" className="block text-xs font-bold">
          {id.settings.nicknameLabel}
        </label>
        <div className="flex gap-2">
          <input
            id="nickname-input"
            type="text"
            maxLength={25}
            value={nickname}
            onChange={(event) => setNickname(event.target.value)}
            placeholder={id.settings.nicknamePlaceholder}
            className="min-h-[44px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900"
          />
          <button
            type="button"
            onClick={() => void saveNickname()}
            className="min-h-[44px] rounded-xl bg-indigo-600 px-4 text-xs font-bold text-white transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
          >
            {id.common.save}
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between rounded-2xl border border-slate-200/70 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/70">
        <div>
          <p className="text-xs font-bold">{id.settings.soundLabel}</p>
          <p className="text-[11px] text-slate-500">{id.settings.soundSubtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => void toggleSound()}
          aria-pressed={profile?.soundEnabled ?? true}
          className="min-h-[44px] rounded-xl bg-indigo-600 px-4 text-xs font-bold text-white transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
        >
          {profile?.soundEnabled === false ? id.settings.soundOff : id.settings.soundOn}
        </button>
      </div>

      <div className="flex items-center justify-between rounded-2xl border border-slate-200/70 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/70">
        <p className="text-xs font-bold">{id.settings.themeLabel}</p>
        <div className="flex gap-1.5" role="group" aria-label={id.settings.themeLabel}>
          <button
            type="button"
            aria-pressed={theme === 'dark'}
            onClick={() => chooseTheme('dark')}
            className={`min-h-[44px] rounded-xl px-4 text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 ${
              theme === 'dark'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            🌙 {id.settings.themeDark}
          </button>
          <button
            type="button"
            aria-pressed={theme === 'light'}
            onClick={() => chooseTheme('light')}
            className={`min-h-[44px] rounded-xl px-4 text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 ${
              theme === 'light'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            ☀️ {id.settings.themeLight}
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200/70 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/70">
        <label htmlFor="settings-start-date" className="text-xs font-bold">
          {id.coach.startLabel}
        </label>
        <input
          id="settings-start-date"
          type="date"
          value={profile?.marathonStartDate ?? ''}
          onChange={(event) => void changeStartDate(event.target.value)}
          className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900"
        />
      </div>

      <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200/70 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/70">
        <div>
          <p className="text-xs font-bold">{id.settings.notifTitle}</p>
          <p className="text-[11px] text-slate-500">{id.settings.notifPlaceholder}</p>
          <p className="text-[11px] text-slate-400">{id.settings.notifComingSoon}</p>
        </div>
        <button
          type="button"
          disabled
          className="min-h-[44px] shrink-0 cursor-not-allowed rounded-xl bg-slate-200 px-3.5 text-xs font-bold text-slate-400 dark:bg-slate-800"
        >
          Aktifkan notifikasi
        </button>
      </div>

      <div className="space-y-2 rounded-2xl border border-indigo-500/20 bg-indigo-500/10 p-3">
        <p className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
          {id.settings.resetPackTitle}
        </p>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          {id.settings.resetPackBody}
        </p>
        <button
          type="button"
          onClick={() => void applyResetPack()}
          className="min-h-[44px] w-full rounded-xl bg-indigo-600 text-xs font-bold text-white transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
        >
          {id.settings.resetPackButton}
        </button>
      </div>

      <SettingsDataSection />

      <PwaInstall />

      <AccountSection />

      <div className="space-y-1.5 border-t border-slate-200 pt-2 dark:border-slate-800">
        <p className="text-xs font-bold text-rose-600">{id.settings.dangerTitle}</p>
        <button
          type="button"
          onClick={() => void resetAll()}
          className="min-h-[44px] w-full rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-bold text-rose-600 transition hover:bg-rose-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500 dark:text-rose-400"
        >
          {resetArmed ? id.settings.resetArmed : id.settings.resetButton}
        </button>
        {resetArmed && (
          <p role="note" className="text-[11px] font-bold text-rose-600 dark:text-rose-400">
            {id.settings.resetWarning}
          </p>
        )}
      </div>
    </div>
  )
}
