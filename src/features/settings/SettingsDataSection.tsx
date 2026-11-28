import { useRef, useState } from 'react'
import { exportAllJson, importLegacyMvp } from '@/data/backup'
import type { ImportReport } from '@/data/backup'
import { parseLegacyState } from '@/domain/legacy'
import { playSound } from '@/lib/audio'
import { useToast } from '@/components/ui/toast-context'
import { id } from '@/locales/id'

type Mode = 'merge' | 'replace'

function downloadBackup(json: string) {
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `levelup-backup-${new Date().toISOString().slice(0, 10)}.json`
  anchor.click()
  URL.revokeObjectURL(url)
}

interface Preview {
  habits: number
  logs: number
  journals: number
  gates: number
  skipped: number
  valid: boolean
}

/** Export JSON + Import-from-MVP with preview, mode choice and report. */
export function SettingsDataSection() {
  const { showToast } = useToast()
  const [payloadText, setPayloadText] = useState('')
  const [preview, setPreview] = useState<Preview | null>(null)
  const [mode, setMode] = useState<Mode>('merge')
  const [report, setReport] = useState<ImportReport | null>(null)
  const [busy, setBusy] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

  const payload = payloadText.trim()

  const showPreview = () => {
    const parsed = parseLegacyState(payload || undefined)
    setPreview({
      habits: parsed.habits.length,
      logs: parsed.logs.length,
      journals: parsed.journals.length,
      gates: parsed.gates.length,
      skipped: parsed.skipped.length,
      valid: !parsed.skipped.some((issue) => issue.row === 'payload'),
    })
    setReport(null)
  }

  const runImport = async () => {
    if (!payload) return
    setBusy(true)
    try {
      const result = await importLegacyMvp(payload, { mode })
      setReport(result)
      setPreview(null)
      setPayloadText('')
      playSound('complete')
      showToast(id.settings.importedToast(result.counts.habits, result.counts.logs), 'success')
    } finally {
      setBusy(false)
    }
  }

  const onFileChosen = async (file: File | undefined) => {
    if (!file) return
    const text = await file.text()
    setPayloadText(text)
    setPreview(null)
    setReport(null)
  }

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-darkborder dark:bg-darkcard">
      <h4 className="text-xs font-extrabold tracking-wider text-indigo-600 uppercase dark:text-indigo-400">
        {id.settings.dataTitle}
      </h4>

      <button
        type="button"
        onClick={async () => {
          downloadBackup(await exportAllJson())
          showToast(id.settings.exportToast, 'success')
        }}
        className="min-h-[44px] w-full rounded-xl border border-indigo-500/30 bg-indigo-500/10 py-2.5 text-xs font-bold text-indigo-700 transition hover:bg-indigo-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:text-indigo-300"
      >
        {id.settings.exportButton}
      </button>

      <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
        <p className="text-xs font-bold">{id.settings.importTitle}</p>
        <label htmlFor="import-payload" className="text-[11px] text-slate-500">
          {id.settings.importPasteLabel}
        </label>
        <textarea
          id="import-payload"
          rows={4}
          value={payloadText}
          onChange={(event) => {
            setPayloadText(event.target.value)
            setPreview(null)
          }}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-[11px] focus:ring-2 focus:ring-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900/70"
        />
        <div className="flex gap-2">
          <input
            ref={fileInput}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(event) => void onFileChosen(event.target.files?.[0])}
          />
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            className="min-h-[44px] flex-1 rounded-xl bg-slate-100 px-3 py-2.5 text-xs font-bold text-slate-600 transition hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:bg-slate-800 dark:text-slate-300"
          >
            {id.settings.importFile}
          </button>
          <button
            type="button"
            onClick={showPreview}
            disabled={!payload}
            className="min-h-[44px] flex-1 rounded-xl bg-indigo-600 px-3 py-2.5 text-xs font-bold text-white transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 disabled:opacity-40"
          >
            {id.settings.previewButton}
          </button>
        </div>

        {preview && !preview.valid && (
          <p role="alert" className="text-[11px] font-bold text-rose-600">
            {id.settings.previewInvalid}
          </p>
        )}

        {preview?.valid && (
          <div className="space-y-2 rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-900/70">
            <p className="font-bold">
              {id.settings.previewCounts(
                preview.habits,
                preview.logs,
                preview.journals,
                preview.gates,
              )}
            </p>
            {preview.skipped > 0 && (
              <p className="text-[11px] text-amber-600">
                {id.settings.previewSkipped(preview.skipped)}
              </p>
            )}
            <fieldset className="space-y-1.5">
              <legend className="sr-only">{id.common.importModeLegend}</legend>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="import-mode"
                  checked={mode === 'merge'}
                  onChange={() => setMode('merge')}
                />
                {id.settings.modeMerge}
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="import-mode"
                  checked={mode === 'replace'}
                  onChange={() => setMode('replace')}
                />
                {id.settings.modeReplace}
              </label>
            </fieldset>
            <button
              type="button"
              onClick={() => void runImport()}
              disabled={busy}
              className="min-h-[44px] w-full rounded-xl bg-indigo-600 py-2.5 text-xs font-bold text-white transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 disabled:opacity-40"
            >
              {id.settings.importButton}
            </button>
          </div>
        )}

        {report && (
          <div className="rounded-xl bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300">
            <p className="font-bold">
              {id.settings.previewCounts(
                report.counts.habits,
                report.counts.logs,
                report.counts.journals,
                report.counts.gates,
              )}
            </p>
            {report.skipped.length > 0 && (
              <p className="mt-1 text-[11px] text-amber-600">
                {id.settings.previewSkipped(report.skipped.length)}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
