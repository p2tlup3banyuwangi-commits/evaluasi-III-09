PANDUAN UPDATE: PANEL KE BAWAH + SYNC SIMPEL-S (LOGIN DULU & PERIODE
EVALUASI MENDERTAIL) + CEKLIS KOLOM TABEL DETAIL
Portal Evaluasi TUL III-09 - https://evaluasitiganolsembilan.vercel.app/
========================================================================

TIGA PERUBAHAN DI UPDATE INI
----------------------------
1) PANEL "DATA SPREADSHEET TERHUBUNG" & "DATA SIMPEL-S" DIPINDAHKAN
   PALING BAWAH
   Susunan halaman utama kini:
     Periode Data (paling atas)
     -> Dashboard laporan AP2T (KPI, grafik AI, sorotan, validasi,
        Tabel Detail Laporan)
     -> Kartu "Data Spreadsheet Terhubung"
     -> Panel "Data SIMPEL-S" (paling bawah, di atas footer)
   Kartu petunjuk saat laporan AP2T belum ada juga sudah disesuaikan
   ("Panel Google Sheets & SIMPEL-S di bagian bawah tetap menampilkan
   data periode ini").

2) SYNC SIMPEL-S: SELALU LOGIN DULU + PERIODE SESUAI PILIHAN
   EVALUASI MENDERTAIL DI SITUS SIMPEL-S
   a. LOGIN DULU. Ternyata sesi SIMPEL-S bersifat satu sesi aktif per
      pengguna - token lama bisa gugur kapan saja (misal ketika Anda
      ikut login di situs SIMPEL-S). Sekarang setiap singkron WAJIB
      dimulai dengan login segar ke /api/auth/login (token lama tidak
      dipercaya lebih dari 60 detik), plus re-login otomatis bila
      server menjawab 401. Panel juga menampilkan keterangan alur ini.
   b. PERIODE MENDERTAIL. Pembacaan data mengirim parameter periode
      PERSIS seperti bilah filter "evaluasi mendetail" di situs
      SIMPEL-S (halaman Rekap/Trend/Neraca), untuk SEMUA endpoint
      (rekap, neraca, tren, map-susut):
        month       : dua digit "01".."12" (bukan 1..12)
        month_start / month_end  : 1
        year / year_start / year_end : tahun terpilih
        type & type2: "realisasi" (pilihan Tipe di situs)
        organization_id : 9 (UP3 Banyuwangi, diambil dari hasil login)
        emin        : false (portal tetap membaca versi Dengan Emin
                      DAN Tanpa Emin sekaligus)
   Sudah diuji langsung ke server SIMPEL-S: login OK, rekap Oktober
   2026 mengembalikan 6 wilayah (UP3 + 5 ULP) dengan angka yang sama
   dengan situs.

3) CEKLIS KOLOM DI "TABEL DETAIL LAPORAN"
   Ada tombol baru "Kolom 5/11" (dengan badge jumlah kolom aktif)
   di baris tombol Tabel Detail. Isinya daftar centang semua kolom:
   - DEFAULT HANYA: Pelanggan (Jumlah Pelanggan), Daya (VA),
     kWh Jumlah, dan Jumlah (Rp) - plus kolom identitas
     Golongan Tarif yang selalu tampil.
   - Centang/hilangkan centang sesuka hati; kolom langsung muncul /
     hilang (urutan kolom tetap terjaga).
   - Tombol "Pilih semua" dan "Default" (kembali ke 4 kolom default).
   - Pilihan diingat per tab (Laporan 1 / Laporan 2 / EIS III-07).
     Default EIS: Pelanggan, Daya (VA), kWh, Rp PTL/Tagihan.
     Default Laporan 2: VA/Pel, kWh/Pel, Rp/kWh.
   - Ekspor CSV mengikuti kolom yang dicentang saja.

ISI PAKET INI (5 file kode + 1 patch)
-------------------------------------
perubahan.patch                                -> patch siap `git apply`
src/app/page.tsx                               -> urutan panel: Sheets &
                                                  SIMPEL-S paling bawah
src/components/portal/dashboard.tsx            -> teks kartu petunjuk
                                                  ("di bagian bawah")
src/components/portal/simpel-dashboard.tsx     -> pesan "login dulu,
                                                  lalu membaca data"
                                                  + keterangan error baru
src/components/portal/tabel-detail.tsx         -> ceklis kolom + default
                                                  Pelanggan/VA/kWh/Rp Total
src/lib/simpel-server.ts                       -> login dulu sebelum sync
                                                  + parameter periode
                                                  evaluasi mendetail situs

Tidak ada perubahan skema database (Prisma/Supabase) di update ini -
tidak perlu menjalankan SQL apa pun. Tidak ada env baru.

LANGKAH AKTIVASI (pilih Opsi A ATAU B)
--------------------------------------
OPSI A - salin file (paling simpel):
  1. Salin seluruh isi folder src/ dari paket ini ke proyek lokal
     Anda, timpa file lama yang namanya sama.
  2. Pastikan struktur folder sama persis.

OPSI B - pakai patch (kalau repo lokal bersih):
  1. Letakkan perubahan.patch di root proyek.
  2. Jalankan:  git apply perubahan.patch

LANJUTAN (wajib, untuk kedua opsi):
  3. Commit + push ke GitHub:
        git add .
        git commit -m "feat: panel Sheets/SIMPEL-S ke bawah, sync
        SIMPEL-S login dulu + periode mendetail, ceklis kolom tabel
        detail"
        git push
  4. Vercel otomatis deploy (project amer-yanti-bwx/
     evaluasitiganolsembilan). Kalau tidak, klik Redeploy di
     dashboard Vercel.

CARA VERIFIKASI SETELAH DEPLOY
------------------------------
  1. Buka https://evaluasitiganolsembilan.vercel.app (login dulu),
     hard refresh (Ctrl+Shift+R) supaya mengambil bundle baru.
  2. Scroll ke bawah halaman utama -> kartu "Data Spreadsheet
     Terhubung" dan panel "Data SIMPEL-S" berada PALING BAWAH,
     sesudah Tabel Detail Laporan.
  3. Panel SIMPEL-S memuat data periode terpilih dengan alur
     login-dulu (mis. "Dibaca langsung dari SIMPEL-S: <waktu> -
     periode Oktober 2026"). Angka susut per ULP = angka di situs
     SIMPEL-S. Tombol "Perbarui" melakukan sync ulang (login lagi).
  4. Ganti Bulan/Tahun di "Periode Data" -> panel ikut ganti periode
     (bulan yang belum ada datanya tampil kosong/bersih).
  5. Buka "Tabel Detail Laporan" -> klik tombol "Kolom 5/11":
     default tercentang hanya Pelanggan, Daya (VA), kWh Jumlah, dan
     Jumlah (Rp). Centang kolom lain (mis. kWh LWBP) -> kolom langsung
     muncul; tombol "Default" mengembalikan 4 kolom default; ekspor
     CSV mengikuti kolom yang tampil.
