/**
 * All user-facing strings (Bahasa Indonesia), grouped by feature.
 * Copy is ported from legacy/mvp.html — keep the MVP wording unless a
 * DECISIONS.md entry says otherwise.
 */

export const id = {
  common: {
    appTagline: 'Road to 2027 🚀',
    cancel: 'Batal',
    save: 'Simpan',
    delete: 'Hapus',
    edit: 'Edit',
    close: 'Tutup',
    confirm: 'Konfirmasi',
    today: 'Hari ini',
    themeToLight: 'Ganti ke tema terang',
    themeToDark: 'Ganti ke tema gelap',
    settings: 'Pengaturan Aplikasi',
  },
  header: {
    storageBadge: 'Tersimpan lokal',
    storageBadgeTitle: 'Data disimpan otomatis di perangkat',
    greetingFallback: 'Bangkit & Fokus!',
    greetingPagi: 'Selamat Pagi',
    greetingSiang: 'Selamat Siang',
    greetingSore: 'Selamat Sore',
    greetingMalam: 'Selamat Malam',
  },
  gamification: {
    levelPrefix: 'Lv.',
    xpPerLevel: 'XP',
    quoteWrapper: (quote: string) => `"${quote}"`,
    levelUpToast: (level: number) => `🎉 Naik level! Kamu sekarang Level ${level}!`,
  },
  toast: {
    checkInDone: (name: string) => `+10 XP! "${name}" selesai! 🔥`,
    targetReached: (name: string, target: number) =>
      `🎯 Target tercapai! "${name}" (${target}/${target}) selesai!`,
    increment: (next: number, target: number, unit: string) =>
      `+1 (${next}/${target}${unit ? ' ' + unit : ''})`,
    counterReset: (name: string) => `Hitungan "${name}" direset`,
    undone: (name: string) => `"${name}" dibatalkan`,
    markedDone: 'Ditandai Selesai! 🔥',
    markedSkipped: '❄️ Hari ini di-Skip. Streak tetap aman!',
    markedMissed: 'Ditandai Missed. Tulis alasannya di Jurnal 📓',
    resetToNone: 'Status direset.',
  },
  calendar: {
    days: ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'] as readonly string[],
    viewingOtherDate: 'Melihat catatan tanggal lain',
    backToToday: 'Kembali ke hari ini',
    dayAria: (day: string, date: number, isToday: boolean) =>
      `${day} tanggal ${date}${isToday ? ' (Hari ini)' : ''}`,
    prevWeek: 'Minggu sebelumnya',
    nextWeek: 'Minggu berikutnya',
  },
  today: {
    todayLabel: 'Hari Ini',
    progressOf: (done: number, total: number) => `${done} dari ${total} Selesai`,
    subtitleNoHabits: 'Buat kebiasaan pertama untuk mulai melacak.',
    subtitleNoSchedule: 'Tidak ada jadwal kebiasaan pada tanggal ini.',
    subtitlePerfect: 'Hari sempurna (+25 XP bonus)! Semua tuntas! 🎉',
    subtitleHalf: 'Setengah jalan terlewati! Selesaikan sisanya!',
    subtitleStart: 'Jangan ditunda! Mulai dari yang paling mudah.',
    bestStreak: (days: number) => `🔥 Best Streak: ${days} Hari`,
    restDayTitle: 'Hari Istirahat / Tidak Ada Jadwal',
    restDayBody: 'Kebiasaan yang terjadwal di hari lain tetap aman streak-nya.',
    groupPagi: '🌅 Pagi Hari',
    groupSiang: '☀️ Siang Hari',
    groupMalam: '🌙 Malam Hari',
    menuAria: 'Opsi status dan edit',
    markDone: (isDone: boolean) => (isDone ? 'Batalkan selesai' : 'Tandai selesai'),
    menuDone: '✅ Done',
    menuSkip: '❄️ Skip',
    menuMissed: '⚠️ Missed',
    menuReset: '🔄 Reset',
    fabAria: 'Tambah Kebiasaan Baru',
    emptyTitle: 'Mulai Lembaran Baru 2027',
    emptyBody:
      'Belum ada kebiasaan aktif. Buat satu kebiasaan kecil sekarang atau langsung gunakan 6 kebiasaan Paket Reset anti-malas.',
    emptyCreate: '+ Buat kebiasaan pertama',
    emptyResetPack: '⚡ Pakai paket reset',
    resetPackAdded: (count: number) => `⚡ ${count} kebiasaan Paket Reset ditambahkan!`,
    resetPackAllExists: 'Semua kebiasaan Paket Reset sudah ada!',
  },
} as const

export type Locale = typeof id
