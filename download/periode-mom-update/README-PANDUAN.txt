PANDUAN UPDATE: PERIODE GLOBAL (BULAN & TAHUN TERPISAH) + TABEL DETAIL
PENUH + MENU PERBANDINGAN MoM
Portal Evaluasi TUL III-09 - https://evaluasitiganolsembilan.vercel.app/
========================================================================

TIGA FITUR BARU DI UPDATE INI
-----------------------------
1) PERIODE GLOBAL - BULAN & TAHUN DIPISAH (TERPISAH)
   Di atas halaman utama kini ada bilah "Periode Data" dengan DUA
   dropdown terpisah: satu khusus BULAN (Januari..Desember), satu
   khusus TAHUN. Semua data terhubung otomatis mengikuti periode
   yang dipilih di situ:
   - Dashboard laporan AP2T (kartu KPI, grafik, tabel, panel validasi)
   - Kartu "Data Spreadsheet Terhubung" (Google Sheets)
   - Panel "Data SIMPEL-S" (monitoring susut)
   Saat halaman baru dibuka, periode awal otomatis = laporan terbaru.

2) TABEL DETAIL LAPORAN TAMPIL PENUH (TANPA SCROLLBAR)
   Tab Laporan 1 / Laporan 2 / EIS III-07 kini menampilkan SEMUA
   baris tanpa dibatasi tinggi 520px - tidak ada lagi scrollbar
   vertikal (tinggal scroll horizontal otomatis kalau layar sempit).

3) MENU BARU "PERBANDINGAN MoM" DI HEADER
   Tombol baru di header (ikon panah dua arah). Saat dibuka ia
   membandingkan periode terpilih vs bulan sebelumnya:
   - Laporan AP2T: Pendapatan, Energi Terjual (kWh), Pelanggan,
     Daya Teraan, Tarif Efektif - lengkap dengan selisih & persen
     (hijau = naik baik, merah = turun).
   - SIMPEL-S: Susut % UP3 & tiap ULP, Salur, Jual. Untuk susut,
     arah dibalik: turun = membaik (hijau), naik = memburuk (merah).
   - Ringkasan otomatis (mis. "Pendapatan naik 3,2% dibanding
     November 2025").
   Perbandingan ikut periode global; bila laporan salah satu bulan
   belum ada, muncul keterangan dan saran mengunggah.

PERUBAHAN PADA KARTU GOOGLE SHEETS
----------------------------------
/api/spreadsheet/baca kini menerima ?bulan=&tahun=. Server mendeteksi
baris header bulan (Jan/Januari, Feb/Februari, ..., Des) pada tiap
sheet; bila dikenali, tabel metrik pada kartu menampilkan kolom nilai
BULAN TERPILIH dan kolom BULAN SEBELUMNYA (untuk laporan bulan sebelum
Januari dipakai nilai terakhir karena Desember tahun lama tidak ada
di sheet tahun berjalan). Bila sheet tidak punya header bulan, kartu
tetap menampilkan "Nilai terakhir" seperti sebelumnya.

ISI PAKET INI (8 file kode + 1 patch)
-------------------------------------
perubahan.patch                                 -> patch siap `git apply`
src/app/page.tsx                                -> bilah Periode Data global
                                                   + tombol Perbandingan MoM
src/app/api/spreadsheet/baca/route.ts           -> deteksi kolom bulan &
                                                   nilai per periode
src/components/portal/periode-bar.tsx           -> BARU: pemilih bulan &
                                                   tahun terpisah
src/components/portal/dashboard.tsx             -> ikut periode global,
                                                   kartu petunjuk bila
                                                   periode kosong
src/components/portal/spreadsheet-dashboard.tsx -> kartu Sheets ikut
                                                   periode global
src/components/portal/simpel-dashboard.tsx      -> SIMPEL-S ikut periode
                                                   global (?bulan=&tahun=)
src/components/portal/tabel-detail.tsx          -> tabel tampil penuh
                                                   tanpa scrollbar
src/components/portal/perbandingan-panel.tsx    -> BARU: dialog
                                                   Perbandingan MoM

Tidak ada perubahan skema database (Prisma/Supabase) di update ini -
tidak perlu menjalankan SQL apa pun.

LANGKAH AKTIVASI (pilih Opsi A ATAU B)
--------------------------------------
OPSI A - salin file (paling simpel):
  1. Salin seluruh isi folder src/ dari paket ini ke proyek lokal Anda,
     timpa file lama yang namanya sama.
  2. Pastikan struktur folder sama persis.

OPSI B - pakai patch (kalau repo lokal bersih):
  1. Letakkan perubahan.patch di root proyek.
  2. Jalankan:  git apply perubahan.patch

LANJUTAN (wajib, untuk kedua opsi):
  3. Commit + push ke GitHub:
        git add .
        git commit -m "feat: periode global bulan+tahun terpisah, tabel
        detail penuh, menu Perbandingan MoM"
        git push
  4. Vercel otomatis deploy (project amer-yanti-bwx/evaluasitiganolsembilan).
     Kalau tidak, klik Redeploy di dashboard Vercel.

CARA VERIFIKASI SETELAH DEPLOY
------------------------------
  1. Buka https://evaluasitiganolsembilan.vercel.app (login dulu),
     hard refresh (Ctrl+Shift+R) supaya mengambil bundle baru.
  2. Cek bilah "Periode Data - <Bulan> <Tahun>" di paling atas isi
     halaman dengan dua dropdown (bulan, tahun) terpisah.
  3. Ganti bulan/tahun -> kartu Google Sheets, panel SIMPEL-S, dan
     dashboard AP2T ikut berganti (bila datanya ada).
  4. Klik tombol "Perbandingan MoM" di header -> dialog membandingkan
     bulan terpilih vs bulan sebelumnya (AP2T + SIMPEL-S).
  5. Buka "Tabel Detail Laporan" -> semua baris tampil penuh, tidak
     ada scrollbar vertikal.
