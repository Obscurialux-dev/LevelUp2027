import { NotebookPen } from 'lucide-react'
import { PagePlaceholder } from '@/components/PagePlaceholder'

export function JournalPage() {
  return (
    <PagePlaceholder
      eyebrow="Jurnal"
      title="Catatan & Evaluasi Diri"
      description="Catat mood, alasan tugas tertunda, atau kemenangan kecil hari ini. Draft tidak akan hilang saat berpindah tab."
      phase="Phase 2"
      icon={<NotebookPen className="size-6" />}
      bullets={[
        'Pemilih mood harian',
        'Catatan singkat dan alasan kendala',
        'Riwayat refleksi yang bisa dibuka lagi',
        'Penyimpanan lokal tanpa menunggu jaringan',
      ]}
    />
  )
}
