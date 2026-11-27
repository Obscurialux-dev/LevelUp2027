import { ArrowLeft, Settings } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PagePlaceholder } from '@/components/PagePlaceholder'

export function SettingsPage() {
  return (
    <div className="space-y-4">
      <Link
        to="/today"
        className="inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-xs font-bold text-indigo-600 hover:bg-indigo-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:text-indigo-400"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Kembali ke Hari Ini
      </Link>

      <PagePlaceholder
        eyebrow="Pengaturan"
        title="Pengaturan & Preferensi"
        description="Tema terang/gelap sudah aktif sekarang. Preferensi lain, termasuk impor data MVP dan backup, menyusul di Phase 2."
        phase="Phase 2"
        icon={<Settings className="size-6" />}
        bullets={[
          'Nama panggilan dan efek suara',
          'Import dari MVP + Export JSON',
          'Tanggal mulai marathon dan notifikasi',
          'Hapus data dengan konfirmasi',
        ]}
      />
    </div>
  )
}
