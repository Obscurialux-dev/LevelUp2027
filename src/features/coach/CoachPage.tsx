import { Flame } from 'lucide-react'
import { PagePlaceholder } from '@/components/PagePlaceholder'

export function CoachPage() {
  return (
    <PagePlaceholder
      eyebrow="Coach Lari"
      title="Coach Lari: Nol → Full Marathon"
      description="Roadmap 24 minggu menuju 42,2 km: fondasi, basis, spesifik maraton, lalu taper dan race week. Target utama tetap FINISH sehat."
      phase="Phase 2"
      icon={<Flame className="size-6" />}
      bullets={[
        'Detail sesi 24 minggu dan minggu aktif',
        '3 gerbang kelulusan Go / No-Go',
        'Sinkronkan jadwal lari ke habit',
        'Strength A/B dan timer latihan',
      ]}
    />
  )
}
