/** SUB-TAB 3: Panduan & Race — static coaching wisdom, ported verbatim. */
export function GuideTab() {
  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-darkborder dark:bg-darkcard">
        <h4 className="text-xs font-extrabold tracking-wider text-amber-500 uppercase">
          🏆 5 Aturan Emas &amp; Lampu Lalu Lintas Nyeri
        </h4>
        <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
          <li>
            <b>1. 80–90% Easy:</b> Bisa ngobrol kalimat penuh (skala 3–4/10).
          </li>
          <li>
            <b>2. Naik Pelan:</b> Volume naik maks ±10%, ada minggu ringan tiap 3–4 minggu.
          </li>
          <li>
            <b>3. Jalan Bukan Gagal:</b> Run/walk terjadwal dipakai dari Mgg 1 sampai finish.
          </li>
        </ul>
        <div className="space-y-1.5 border-t border-slate-100 pt-2 text-[11px] dark:border-slate-800">
          <p className="rounded-xl bg-emerald-500/10 p-2 text-emerald-700 dark:text-emerald-300">
            🟢 <b>Hijau:</b> Pegal otot ringan yang hilang saat pemanasan → Lanjut.
          </p>
          <p className="rounded-xl bg-amber-500/10 p-2 text-amber-700 dark:text-amber-300">
            🟡 <b>Kuning:</b> Nyeri 3–4/10 menetap saat lari → Kurangi / libur 2–3 hari.
          </p>
          <p className="rounded-xl bg-rose-500/10 p-2 text-rose-700 dark:text-rose-300">
            🔴 <b>Merah:</b> Nyeri tajam, titik di tulang, pincang, bengkak → <b>STOP</b> &amp;
            periksa dokter/fisio.
          </p>
        </div>
      </div>

      <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4 dark:border-darkborder dark:bg-darkcard">
        <h4 className="text-xs font-extrabold tracking-wider text-sky-500 uppercase">
          💧 Nutrisi, Tropis &amp; Ramadan
        </h4>
        <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
          <li>
            • <b>Jangan diet defisit ekstrem:</b> Makan cukup karbo &amp; protein. Long run wajib
            sarapan ringan 1–2 jam sebelumnya.
          </li>
          <li>
            • <b>Minuman manis:</b> Sehari-hari ganti air putih/kopi/teh tawar. Minuman manis/gel
            hanya dipakai saat long run (&gt;75 mnt) target <b>30–60g karbo/jam</b>.
          </li>
          <li>
            • <b>Panas tropis:</b> Lari sebelum 07:00 atau setelah 17:30. Pace melambat 15–30 dtk/km
            itu wajar, ikuti <i>talk test</i>.
          </li>
          <li>
            • <b>Puasa Ramadan (±Feb–Mar 2027, Fase 2):</b> Geser lari ke setelah berbuka dan
            kurangi volume ±20–30%, jangan lompati minggu.
          </li>
        </ul>
      </div>

      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-darkborder dark:bg-darkcard">
        <h4 className="text-xs font-extrabold tracking-wider text-indigo-600 uppercase dark:text-indigo-400">
          🏁 Strategi Race Day (42,2 km)
        </h4>
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-2.5 text-[11px] dark:bg-slate-900/70">
          <div>
            <span className="text-slate-400">Tes 10K 60:00</span> → <b>FM ±5:00</b>
          </div>
          <div>
            <span className="text-slate-400">Tes 10K 65:00</span> → <b>FM ±5:25</b>
          </div>
          <div>
            <span className="text-slate-400">Tes 10K 70:00</span> → <b>FM ±5:50</b>
          </div>
          <div>
            <span className="text-slate-400">Tes 10K 75:00</span> → <b>FM ±6:15</b>
          </div>
        </div>
        <ol className="list-inside list-decimal space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
          <li>
            Pola <b>8&apos; lari / 1&apos; jalan</b> dari km 1 (turunkan ke 5:1 atau 3:1 setelah km
            30).
          </li>
          <li>
            <b>5 km pertama sengaja 20–30 detik/km lebih lambat</b> dari rencana.
          </li>
          <li>
            Jalan di setiap aid station, ambil karbo tiap ±40 menit (sudah dicoba di long run).
          </li>
          <li>Pakai pelumas anti-gesek (vaselin/balm) di titik gesekan.</li>
        </ol>
      </div>

      <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4 dark:border-darkborder dark:bg-darkcard">
        <h4 className="text-xs font-extrabold tracking-wider text-rose-500 uppercase">
          🔄 Kalau Rencana Meleset
        </h4>
        <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
          <p>
            • <b>Lewat 1–3 hari:</b> Lanjut jadwal. Jangan &quot;membayar&quot; sesi yang terlewat.
          </p>
          <p>
            • <b>Lewat 4–7 hari (sakit/lembur):</b> Ulangi minggu tersebut.
          </p>
          <p>
            • <b>Lewat 10–14 hari:</b> Mundur 2 minggu di plan.
          </p>
          <p>
            • <b>Demam/flu:</b> Libur total sampai 2 hari bebas demam.
          </p>
        </div>
      </div>
    </div>
  )
}
