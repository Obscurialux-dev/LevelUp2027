import { Compass } from 'lucide-react'
import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm dark:border-darkborder dark:bg-darkcard">
      <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
        <Compass aria-hidden="true" className="size-7" />
      </div>
      <h1 className="mt-4 text-lg font-extrabold text-slate-900 dark:text-white">
        Halaman tidak ditemukan
      </h1>
      <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
        Tautan ini tidak ada di LevelUp 2027. Kembali ke hari ini untuk melanjutkan.
      </p>
      <Link
        to="/today"
        className="mt-5 inline-flex min-h-11 items-center justify-center rounded-xl bg-indigo-600 px-4 text-xs font-bold text-white shadow-md shadow-indigo-500/25 transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
      >
        Kembali ke Hari Ini
      </Link>
    </section>
  )
}
