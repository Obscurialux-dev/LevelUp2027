import { BarChart3 } from 'lucide-react'
import { PagePlaceholder } from '@/components/PagePlaceholder'

export function StatsPage() {
  return (
    <PagePlaceholder
      eyebrow="Statistik"
      title="Statistik & Konsistensi"
      description="Lihat pola 30 hari dan 13 minggu terakhir. Statistik dihitung dari data lokal, jadi tetap terbuka saat offline."
      phase="Phase 2"
      icon={<BarChart3 className="size-6" />}
      bullets={[
        'Sukses 30 hari, streak terbaik, total XP',
        'Grafik batang 7 hari terakhir',
        'Heatmap konsistensi 13 minggu',
        'Performa per kebiasaan',
      ]}
    />
  )
}
