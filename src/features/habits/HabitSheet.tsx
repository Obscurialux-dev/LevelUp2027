import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { QUICK_HABIT_TEMPLATES } from '@/domain/data/templates'
import type { Habit, HabitColor } from '@/domain/schemas'
import { createHabit, softDeleteHabit, updateHabit } from '@/data/repositories'
import { playSound } from '@/lib/audio'
import { triggerHaptic } from '@/lib/haptics'
import { Sheet } from '@/components/ui/Sheet'
import { useToast } from '@/components/ui/toast-context'
import { todayKey } from '@/lib/date'
import { id } from '@/locales/id'
import { habitFormSchema } from './habitFormSchema'
import type { HabitFormValues } from './habitFormSchema'
import { ColorPicker, DayChips, IconPicker } from './HabitSheetControls'

const TEMPLATE_SHORT_LABEL: Record<string, string> = {
  water: 'Minum air (8 gelas)',
  reading: 'Baca 5 halaman',
  coding: 'Upgrade Skill 30m',
  sleep: 'Tidur < 23:30',
  'zero-sugar': 'Zero Sugar',
  exercise: 'Olahraga 15m',
}

const TIME_CAPITAL: Record<string, string> = { pagi: 'Pagi', siang: 'Siang', malam: 'Malam' }

const TEMPLATE_CHIP_CLASS: Record<HabitColor, string> = {
  indigo: 'bg-indigo-500/10 border-indigo-500/25',
  emerald: 'bg-emerald-500/10 border-emerald-500/25',
  amber: 'bg-amber-500/10 border-amber-500/25',
  rose: 'bg-rose-500/10 border-rose-500/25',
  purple: 'bg-purple-500/10 border-purple-500/25',
  blue: 'bg-blue-500/10 border-blue-500/25',
}

const FREQ_BUTTON = {
  active:
    'min-h-[44px] rounded-xl px-3 py-2 text-xs font-bold bg-indigo-600 text-white transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500',
  idle: 'min-h-[44px] rounded-xl px-3 py-2 text-xs font-bold bg-slate-100 text-slate-600 transition dark:bg-slate-800 dark:text-slate-300',
} as const

const INPUT_CLASS =
  'w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900'

const EMPTY_VALUES: HabitFormValues = {
  name: '',
  timeOfDay: 'pagi',
  reminder: '07:00',
  days: [0, 1, 2, 3, 4, 5, 6],
  target: 1,
  unit: '',
  color: 'indigo',
  icon: '🎯',
}

interface HabitSheetProps {
  open: boolean
  editing: Habit | null
  onClose: () => void
}

export function HabitSheet({ open, editing, onClose }: HabitSheetProps) {
  const { showToast } = useToast()
  const [freqMode, setFreqMode] = useState<'everyday' | 'custom'>('everyday')
  const [deleteArmed, setDeleteArmed] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<HabitFormValues>({
    resolver: zodResolver(habitFormSchema),
    defaultValues: EMPTY_VALUES,
  })
  const days = watch('days')

  useEffect(() => {
    if (!open) return
    setDeleteArmed(false)
    if (editing) {
      setFreqMode(editing.days.length === 7 ? 'everyday' : 'custom')
      reset({ ...editing, days: [...editing.days] })
    } else {
      setFreqMode('everyday')
      reset(EMPTY_VALUES)
    }
  }, [open, editing, reset])

  const submit = handleSubmit(
    async (values) => {
      if (editing) {
        await updateHabit(editing.id, values)
        showToast(id.habits.updatedToast(values.name), 'success')
      } else {
        await createHabit({ ...values, createdOn: todayKey(), kind: 'custom' })
        showToast(id.habits.createdToast(values.name), 'success')
      }
      playSound('complete')
      onClose()
    },
    () => {
      const first = errors.name?.message ?? errors.days?.message ?? errors.reminder?.message
      if (first) showToast(first, 'warn')
    },
  )

  const quickAdd = async (templateId: string) => {
    const template = QUICK_HABIT_TEMPLATES.find((entry) => entry.templateId === templateId)
    if (!template) return
    await createHabit({
      name: template.name,
      timeOfDay: template.timeOfDay,
      reminder: template.reminder,
      color: template.color,
      icon: template.icon,
      days: [...template.days],
      target: template.target,
      unit: template.unit,
      createdOn: todayKey(),
      kind: template.kind,
      templateId: template.templateId,
    })
    playSound('complete')
    triggerHaptic(35)
    showToast(id.habits.createdToast(template.name), 'success')
    onClose()
  }

  const onDelete = async () => {
    if (!editing) return
    if (!deleteArmed) {
      setDeleteArmed(true) // two-step confirm, like the MVP
      return
    }
    await softDeleteHabit(editing.id)
    playSound('undo')
    showToast(id.habits.deletedToast)
    onClose()
  }

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
      title={editing ? id.habits.editTitle : id.habits.createTitle}
      subtitle={editing ? id.habits.editSubtitle : id.habits.createSubtitle}
    >
      <form onSubmit={(event) => void submit(event)} noValidate>
        <div className="space-y-3.5">
          {!editing && (
            <div>
              <p className="mb-2 text-xs font-bold text-indigo-600 dark:text-indigo-400">
                {id.habits.instantTemplates}
              </p>
              <div className="flex gap-2 overflow-x-auto pb-2">
                {QUICK_HABIT_TEMPLATES.map((template) => (
                  <button
                    key={template.templateId}
                    type="button"
                    onClick={() => void quickAdd(template.templateId)}
                    className={`min-h-[64px] shrink-0 rounded-xl border px-3 py-2 text-left transition hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:hover:bg-white/5 ${TEMPLATE_CHIP_CLASS[template.color]}`}
                  >
                    <span className="text-sm" aria-hidden="true">
                      {template.icon}
                    </span>
                    <p className="mt-0.5 text-xs font-bold">
                      {TEMPLATE_SHORT_LABEL[template.templateId] ?? template.name}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {template.target > 1
                        ? id.habits.templateCounter
                        : TIME_CAPITAL[template.timeOfDay]}{' '}
                      • {template.reminder}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label htmlFor="habit-name" className="mb-1 block text-xs font-bold">
              {id.habits.labelName}
            </label>
            <input
              id="habit-name"
              type="text"
              maxLength={80}
              placeholder={id.habits.placeholderName}
              {...register('name')}
              className={INPUT_CLASS}
            />
            {errors.name && (
              <p role="alert" className="mt-1 text-[11px] font-bold text-rose-600">
                {errors.name.message}
              </p>
            )}
          </div>

          <div>
            <p className="mb-1.5 text-xs font-bold">{id.habits.labelFrequency}</p>
            <div className="mb-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                aria-pressed={freqMode === 'everyday'}
                onClick={() => {
                  setFreqMode('everyday')
                  setValue('days', [0, 1, 2, 3, 4, 5, 6], { shouldValidate: true })
                }}
                className={FREQ_BUTTON[freqMode === 'everyday' ? 'active' : 'idle']}
              >
                {id.habits.freqEveryday}
              </button>
              <button
                type="button"
                aria-pressed={freqMode === 'custom'}
                onClick={() => setFreqMode('custom')}
                className={FREQ_BUTTON[freqMode === 'custom' ? 'active' : 'idle']}
              >
                {id.habits.freqCustom}
              </button>
            </div>
            {freqMode === 'custom' && (
              <DayChips
                value={days}
                onChange={(next) => setValue('days', next, { shouldValidate: true })}
              />
            )}
            {errors.days && (
              <p role="alert" className="mt-1 text-[11px] font-bold text-rose-600">
                {errors.days.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="habit-reminder" className="mb-1 block text-xs font-bold">
                {id.habits.labelReminder}
              </label>
              <input
                id="habit-reminder"
                type="time"
                {...register('reminder')}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900"
              />
              {errors.reminder && (
                <p role="alert" className="mt-1 text-[11px] font-bold text-rose-600">
                  {errors.reminder.message}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="habit-timeofday" className="mb-1 block text-xs font-bold">
                {id.habits.labelTimeOfDay}
              </label>
              <select
                id="habit-timeofday"
                {...register('timeOfDay')}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="pagi">{id.habits.timePagi}</option>
                <option value="siang">{id.habits.timeSiang}</option>
                <option value="malam">{id.habits.timeMalam}</option>
              </select>
            </div>
          </div>

          <details className="group rounded-2xl border border-slate-200 p-3 dark:border-slate-800">
            <summary className="flex min-h-[36px] cursor-pointer list-none items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-300">
              <span>{id.habits.advanced}</span>
              <span className="transition group-open:rotate-180" aria-hidden="true">
                ▼
              </span>
            </summary>
            <div className="mt-2 space-y-3 border-t border-slate-100 pt-3 dark:border-slate-800">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="habit-target"
                    className="mb-1 block text-[11px] font-bold text-slate-500"
                  >
                    {id.habits.labelTarget}
                  </label>
                  <input
                    id="habit-target"
                    type="number"
                    min={1}
                    max={100}
                    {...register('target', { valueAsNumber: true })}
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label
                    htmlFor="habit-unit"
                    className="mb-1 block text-[11px] font-bold text-slate-500"
                  >
                    {id.habits.labelUnit}
                  </label>
                  <input
                    id="habit-unit"
                    type="text"
                    maxLength={20}
                    placeholder={id.habits.placeholderUnit}
                    {...register('unit')}
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
              </div>
              <ColorPicker value={watch('color')} onChange={(color) => setValue('color', color)} />
              <IconPicker value={watch('icon')} onChange={(icon) => setValue('icon', icon)} />
            </div>
          </details>

          <div className="flex flex-col gap-2 pt-1">
            <button
              type="submit"
              className="min-h-[46px] w-full rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
            >
              {id.habits.save}
            </button>
            {editing && (
              <div>
                <button
                  type="button"
                  onClick={() => void onDelete()}
                  className="min-h-[44px] w-full rounded-xl border border-rose-500/30 bg-rose-500/10 py-2.5 text-xs font-bold text-rose-600 transition hover:bg-rose-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500 dark:text-rose-400"
                >
                  {deleteArmed ? id.habits.deleteArmed : id.habits.deleteButton}
                </button>
                {deleteArmed && (
                  <p
                    role="note"
                    className="mt-1.5 text-[11px] font-bold text-rose-600 dark:text-rose-400"
                  >
                    {id.habits.deleteWarning}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </form>
    </Sheet>
  )
}
