// Ported verbatim from legacy/mvp.html GRADUATION_GATES.
export const GRADUATION_GATES = [
  {
    id: 'gate1',
    week: 8,
    title: 'Gerbang 1 (Minggu 8)',
    requirement: 'Lari pelan 30 menit nonstop (maks. 1–2 jeda jalan 30 detik)',
    fallback: 'Jika belum lulus: Ulangi Minggu 7–8 sebelum masuk Fase 2.',
  },
  {
    id: 'gate2',
    week: 16,
    title: 'Gerbang 2 (Minggu 16)',
    requirement: '10 km (boleh pola 8:1) tanpa nyeri yang memburuk',
    fallback: 'Jika belum lulus: Ubah target menjadi Half Marathon (21K) di race yang sama.',
  },
  {
    id: 'gate3',
    week: 21,
    title: 'Gerbang 3 (Minggu 21)',
    requirement: 'Long run ≥ 28–30 km tanpa nyeri berat',
    fallback: 'Jika belum lulus: Turun ke Half Marathon, atau geser FM ke race berikutnya.',
  },
] as const
