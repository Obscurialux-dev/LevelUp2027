import { CalendarCheck2 } from 'lucide-react'
import { PagePlaceholder } from '@/components/PagePlaceholder'

export function TodayPage() {
  return (
    <PagePlaceholder
      eyebrow="Hari Ini"
      title="Bangun momentum hari ini"
      description="Ringkasan progres, streak, dan daftar kebiasaan per waktu akan tampil di sini. Check-in tetap bisa dilakukan tanpa jaringan."
      phase="Phase 2"
      icon={<CalendarCheck2 className="size-6" />}
      bullets={[
        'Progress ring harian, streak terbaik, dan level',
        'Daftar kebiasaan Pagi / Siang / Malam',
        'Tap, long-press, skip, missed, dan habit hitungan',
        'Kalender mingguan dengan mode tanggal lampau',
      ]}
    />
  )
}
