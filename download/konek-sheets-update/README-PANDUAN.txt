PANDUAN AKTIVASI MENU "KONEK SHEETS"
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

ISI PAKET INI
-------------
perubahan.patch                              -> patch siap `git apply` (4 file)
prisma/schema.prisma                         -> file lengkap (ada model SpreadsheetLink)
src/app/page.tsx                             -> file lengkap (tombol Konek Sheets di header)
src/app/api/spreadsheet/route.ts             -> API baru (GET/POST/DELETE)
src/components/portal/spreadsheet-dialog.tsx -> dialog UI baru
supabase/tambah-tabel-spreadsheet.sql        -> DDL tabel SpreadsheetLink (idempotent)

LANGKAH AKTIVASI (pilih Opsi A ATAU B)
--------------------------------------
OPSI A - salin file (paling simpel):
  1. Salin 5 file dari folder src/ dan prisma/ ke proyek lokal Anda,
     timpa file lama untuk page.tsx dan schema.prisma.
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
        git commit -m "feat: menu Konek Sheets (tautkan Google Sheets)"
        git push
  5. Vercel akan otomatis deploy. Kalau tidak, klik Redeploy di dashboard
     Vercel (project amer-yanti-bwx/evaluasitiganolsembilan).

FITUR BACA REAL-TIME (baru)
---------------------------
Setelah deploy, dialog Konek Spreadsheet otomatis membaca ISI sheet
langsung dari Google setiap kali dibuka (maks 5 tautan terbaru) dan ada
tombol ikon panah-putar di setiap kartu untuk baca ulang manual. Yang
ditampilkan: daftar sheet + ukurannya, metrik penting terdeteksi
(susut, capaian, target, jual, salur, gap, EWS, kode ULP), pratinjau
sheet pertama, dan waktu pembacaan. Jadi kalau spreadsheet di Google
diubah, tekan baca ulang -> angka di portal ikut terbaru.
Syarat: sheet dibagikan "Anyone with the link: Viewer".

CARA VERIFIKASI
---------------
  - curl -i https://evaluasitiganolsembilan.vercel.app/api/spreadsheet
    -> harus berhenti mengembalikan 404 (nanti jadi 401 "Belum login", itu benar).
  - Buka web, LOGIN dulu (tombol hanya tampil setelah login, posisinya di
    header antara tombol "Target"/badge role dan "Kinerja KPI"), lalu cari
    tombol "Konek Sheets" berikon tautan (Link2).
  - Kalau tab browser lama masih terbuka, lakukan hard refresh
    (Ctrl+Shift+R) supaya mengambil bundle baru.
