PANDUAN AKTIVASI MENU "KONEK SHEETS" + DATA SIMPEL-S
Portal Evaluasi TUL III-09 - https://evaluasitiganolsembilan.vercel.app/
========================================================================

KENAPA MENU TIDAK MUNCUL?
-------------------------
Sudah dicek langsung ke situs yang live:
1. String "Konek Sheets" TIDAK ADA di bundle JavaScript produksi
   (yang ada hanya teks "Kinerja KPI" dari fitur sebelumnya).
2. Endpoint /api/spreadsheet mengembalikan 404 di Vercel.

Artinya: kode fitur Konek Sheets BELUM ada di repo GitHub, jadi Vercel
masih menjalankan versi lama. Kode fitur ini sudah lengkap dan lolos
build (build:vercel OK) - hanya belum tersinkron ke repo Anda.

ISI PAKET INI (12 file)
-----------------------
perubahan.patch                                -> patch siap `git apply`
                                                  (semua perubahan, teruji
                                                  diterapkan bersih)
prisma/schema.prisma                           -> file lengkap (model
                                                  SpreadsheetLink)
src/app/page.tsx                               -> file lengkap (tombol Konek
                                                  Sheets + panel SIMPEL-S)
src/app/api/spreadsheet/route.ts               -> API tautan (GET/POST/DELETE)
src/app/api/spreadsheet/baca/route.ts          -> API baca isi Google Sheets
src/app/api/simpel/baca/route.ts               -> API BARU: data SIMPEL-S
src/app/api/ai/chat/route.ts                   -> Asisten AI (konteks DB +
                                                  spreadsheet + SIMPEL-S)
src/components/portal/spreadsheet-dialog.tsx   -> dialog Konek Sheets
src/components/portal/spreadsheet-dashboard.tsx-> kartu sheet di dashboard
src/components/portal/simpel-dashboard.tsx     -> BARU: panel data SIMPEL-S
src/lib/baca-sheet-server.ts                   -> pembaca sheet utk AI
src/lib/simpel-server.ts                       -> BARU: klien SIMPEL-S
supabase/tambah-tabel-spreadsheet.sql          -> DDL tabel SpreadsheetLink
                                                  (idempotent)

LANGKAH AKTIVASI (pilih Opsi A ATAU B)
--------------------------------------
OPSI A - salin file (paling simpel):
  1. Salin semua file/folder dari src/ dan prisma/ ke proyek lokal Anda,
     timpa file lama yang namanya sama.
  2. Pastikan struktur folder sama persis.

OPSI B - pakai patch (kalau repo lokal bersih):
  1. Letakkan perubahan.patch di root proyek.
  2. Jalankan:  git apply perubahan.patch

LANJUTAN (wajib, untuk kedua opsi):
  3. Buka Supabase SQL Editor (project qbjllrnbjnsbxvxxnpnp), jalankan
     supabase/tambah-tabel-spreadsheet.sql. Aman diulang (idempotent).
     - Tabel kinerja belum dibuat? Jalankan juga tambah-tabel-kinerja.sql
       (sudah diberikan sebelumnya) supaya halaman Kinerja tidak lagi
       menampilkan "Database belum siap".
  4. Commit + push ke GitHub:
        git add .
        git commit -m "feat: menu Konek Sheets + data SIMPEL-S real-time"
        git push
  5. Vercel akan otomatis deploy. Kalau tidak, klik Redeploy di dashboard
     Vercel (project amer-yanti-bwx/evaluasitiganolsembilan).

FITUR 1 - BACA REAL-TIME GOOGLE SHEETS
--------------------------------------
1) DI DASHBOARD UTAMA: setelah login, di atas tabel evaluasi ada seksi
   "Data Spreadsheet Terhubung" berbentuk kartu per tautan. Otomatis
   membaca 3 tautan terbaru saat halaman dibuka; tombol panah-putar di
   kartu = baca ulang satu, tombol "Perbarui Semua" = baca ulang semua.
2) DI DIALOG KONEK SHEETS: pembacaan otomatis maks 5 tautan + pratinjau
   isi sheet pertama.
3) Syarat: sheet dibagikan "Anyone with the link: Viewer".

FITUR 2 - DATA SIMPEL-S (https://194.233.74.59)
-----------------------------------------------
Portal sekarang OTOMATIS masuk ke aplikasi SIMPEL-S (monitoring susut
PLN) memakai akun yang Anda berikan dan membaca data real-time:

1) DI DASHBOARD UTAMA: seksi baru "Data SIMPEL-S - Monitoring Susut
   UP3 Banyuwangi" berisi:
   - Kartu ringkasan: Susut UP3 bulan terakhir, Salur, Jual, Kumulatif.
   - Tabel per ULP: Salur/Jual/Susut kWh/Susut %/I2R %
     (Banyuwangi Kota, Rogojampi, Muncar, Genteng, Jajag).
   - Lipatan "Rekap tanpa EMIN" (versi susut tanpa EMIN).
   - Lipatan "Tren susut % bulanan" (Jan-Des dari SIMPEL-S).
   - Tombol "Perbarui" = baca ulang; "Buka SIMPEL-S" = ke aplikasi asli.
2) DI ASISTEN AI: setiap jawaban kini menyertakan tiga sumber konteks:
   (1) database laporan, (2) spreadsheet terhubung, (3) SIMPEL-S
   (rekap susut per wilayah dengan/tanpa EMIN, neraca energi, tren
   bulanan, kumulatif). AI menyebut sumber jawabannya, mis. "dari
   SIMPEL-S". Cache server 5 menit agar cepat dan tidak membebani
   server SIMPEL-S.

KREDENSIAL SIMPEL-S
-------------------
Login & pembacaan berjalan DI SERVER (bukan browser), jadi aman dari
CORS. User/password diambil dari environment variable Vercel:

  SIMPEL_URL       default https://194.233.74.59  (tidak wajib diisi)
  SIMPEL_USER      default Banyuwangi
  SIMPEL_PASSWORD  default pln

Nilai default sudah tertanam, jadi LANGSUNG JALAN setelah deploy tanpa
mengisi env apa pun. Disarankan tetap set SIMPEL_USER & SIMPEL_PASSWORD
di Vercel (Settings > Environment Variables) supaya ganti password
tinggal ubah env tanpa edit kode. Token SIMPEL-S berlaku 24 jam dan
di-cache server 23 jam; kalau kedaluwarsa server login ulang otomatis.

CATATAN KEAMANAN
----------------
- Password "pln" tertera di percakapan ini; bila akun dipakai bersama,
  pertimbangkan mengganti password di SIMPEL-S lalu update env di Vercel.
- Sertifikat host IP tidak punya domain publik, jadi validasi TLS
  dimatikan khusus untuk koneksi SIMPEL-S ini (read-only).

CARA VERIFIKASI
---------------
  - curl -i https://evaluasitiganolsembilan.vercel.app/api/spreadsheet
    -> harus berhenti mengembalikan 404 (nanti jadi 401 "Belum login").
  - curl -i https://evaluasitiganolsembilan.vercel.app/api/simpel/baca
    -> 401 "Belum login" = route sudah ter-deploy; setelah login di web,
       panggilan ini mengembalikan JSON data susut.
  - Buka web, LOGIN, cek seksi "Data SIMPEL-S" di atas dashboard dan
    tombol "Konek Sheets" di header. Tab lama: hard refresh
    (Ctrl+Shift+R) supaya mengambil bundle baru.
