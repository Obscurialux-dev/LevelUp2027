import { create } from 'zustand'

export interface JournalDraft {
  mood: string
  note: string
}

interface JournalDraftState {
  drafts: Record<string, JournalDraft>
  setDraft: (dateKey: string, draft: JournalDraft) => void
  clearDraft: (dateKey: string) => void
}

/**
 * Unsaved journal input per date, kept outside the saved entries so switching
 * tabs or dates never loses typed text (DECISIONS D-18). Session-scoped by
 * design; saving or deleting an entry clears its draft.
 */
export const useJournalDraftStore = create<JournalDraftState>((set) => ({
  drafts: {},
  setDraft: (dateKey, draft) => set((state) => ({ drafts: { ...state.drafts, [dateKey]: draft } })),
  clearDraft: (dateKey) =>
    set((state) => {
      const next = { ...state.drafts }
      delete next[dateKey]
      return { drafts: next }
    }),
}))
