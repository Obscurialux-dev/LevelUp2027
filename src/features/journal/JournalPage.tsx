import { useEffect, useState } from 'react'
import { deleteJournal, upsertJournal } from '@/data/repositories'
import { useJournals } from '@/data/hooks'
import { playSound } from '@/lib/audio'
import { useToast } from '@/components/ui/toast-context'
import type { JournalEntry } from '@/domain/schemas'
import { id } from '@/locales/id'
import { MoodSelector } from './MoodSelector'
import { useJournalDraftStore } from './journalDraftStore'
import { useDateStore } from '@/features/today/dateStore'
import { useTodayKey } from '@/features/today/useTodayKey'

const MOODS: readonly { emoji: string; label: string }[] = [
  { emoji: '🔥', label: 'On Fire' },
  { emoji: '😊', label: 'Baik' },
  { emoji: '😐', label: 'Biasa' },
  { emoji: '😴', label: 'Ngantuk' },
  { emoji: '🤯', label: 'Overthink' },
]

function formatTime(iso: string): string {
  return new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit' }).format(
    new Date(iso),
  )
}

export function JournalPage() {
  const today = useTodayKey()
  const selectedDate = useDateStore((state) => state.selectedDate)
  const dateKey = selectedDate ?? today

  const journals = useJournals()
  const { showToast } = useToast()
  const drafts = useJournalDraftStore((state) => state.drafts)
  const setDraft = useJournalDraftStore((state) => state.setDraft)
  const clearDraft = useJournalDraftStore((state) => state.clearDraft)

  const [mood, setMood] = useState('🔥')
  const [note, setNote] = useState('')
  const [deleteArmed, setDeleteArmed] = useState(false)

  const entry: JournalEntry | undefined = journals.find((row) => row.entryDate === dateKey)
  const draft = drafts[dateKey]

  useEffect(() => {
    // Preference: local draft > saved entry > defaults (DECISIONS D-18).
    setMood(draft?.mood ?? entry?.mood ?? '🔥')
    setNote(draft?.note ?? entry?.note ?? '')
    setDeleteArmed(false)
  }, [dateKey, entry?.mood, entry?.note, draft?.note, draft?.mood])

  const editNote = (value: string) => {
    setNote(value)
    setDraft(dateKey, { mood, note: value })
  }

  const editMood = (value: string) => {
    setMood(value)
    setDraft(dateKey, { mood: value, note })
  }

  const save = async () => {
    const trimmed = note.trim()
    if (!trimmed) {
      showToast(id.journal.emptyNoteToast)
      return
    }
    await upsertJournal({ entryDate: dateKey, mood, note: trimmed })
    playSound('complete')
    clearDraft(dateKey)
    showToast(id.journal.savedToast, 'success')
  }

  const remove = async () => {
    if (!entry) return
    if (!deleteArmed) {
      setDeleteArmed(true)
      return
    }
    await deleteJournal(dateKey)
    clearDraft(dateKey)
    setDeleteArmed(false)
    showToast(id.journal.deletedToast)
  }

  const history = [...journals].sort((a, b) => b.entryDate.localeCompare(a.entryDate))

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-extrabold">{id.journal.title}</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">{id.journal.subtitle}</p>
      </div>

      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-darkborder dark:bg-darkcard">
        <div>
          <p className="mb-2 text-xs font-bold">
            {id.journal.moodLabel} ({dateKey === today ? id.journal.moodToday : dateKey})
          </p>
          <MoodSelector moods={MOODS} value={mood} onChange={editMood} />
        </div>

        <div>
          <label htmlFor="journal-note" className="mb-1.5 block text-xs font-bold">
            {id.journal.noteLabel}
          </label>
          <textarea
            id="journal-note"
            rows={3}
            value={note}
            maxLength={4000}
            onChange={(event) => editNote(event.target.value)}
            placeholder={id.journal.notePlaceholder}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900/70"
          />
        </div>

        <button
          type="button"
          onClick={() => void save()}
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-500/20 transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
        >
          {id.journal.save}
        </button>

        {entry && (
          <button
            type="button"
            onClick={() => void remove()}
            className="min-h-[44px] w-full rounded-xl border border-rose-500/30 bg-rose-500/10 py-2.5 text-xs font-bold text-rose-600 transition hover:bg-rose-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500 dark:text-rose-400"
          >
            {deleteArmed ? id.journal.deleteArmed : id.journal.delete}
          </button>
        )}
      </div>

      <div className="space-y-2.5">
        <h3 className="text-xs font-bold tracking-wider text-slate-500 uppercase">
          {id.journal.historyTitle}
        </h3>
        <div className="space-y-2.5">
          {history.length === 0 ? (
            <p className="py-4 text-center text-xs text-slate-500">{id.journal.historyEmpty}</p>
          ) : (
            history.map((row) => (
              <div
                key={row.id}
                className="space-y-1.5 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-darkborder dark:bg-darkcard"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-indigo-500">
                    {row.entryDate === today ? id.journal.moodToday : row.entryDate} •{' '}
                    {formatTime(row.createdAt)}
                  </span>
                  <span className="text-lg" aria-hidden="true">
                    {row.mood}
                  </span>
                </div>
                <p className="text-xs leading-relaxed whitespace-pre-line text-slate-700 dark:text-slate-300">
                  {row.note}
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  )
}
