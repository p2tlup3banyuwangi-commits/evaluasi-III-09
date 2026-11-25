# Portal Laporan TUL III-09

Website online untuk **melihat laporan TUL III-09 PLN (Laporan Hasil Pendapatan Rekening Listrik)** secara visual — cukup **upload file Excel**, dashboard grafik langsung terbentuk.

![Stack](https://img.shields.io/badge/Next.js%2016-App%20Router-black) ![DB](https://img.shields.io/badge/Prisma-SQLite-yellow)

## Fitur

- **Upload Excel laporan III-09** (.xlsx / .xls / .csv) dengan **deteksi otomatis kolom**: golongan tarif, jumlah pelanggan, lembar rekening, nilai rekening (Rp), dan UTS/P2TL
- **Pratinjau sebelum simpan** — admin dapat memeriksa hasil pembacaan Excel, mengubah periode (bulan/tahun), dan menimpa data lama bila periode sudah ada
- **Dashboard grafik**: nilai rekening per bulan (bar chart), pendapatan per golongan tarif (pie chart dengan filter periode)
- **Kartu ringkasan**: total pendapatan, jumlah laporan, nilai bulan terakhir + persentase naik/turun, jumlah pelanggan
- **Login admin** (upload/hapus hanya admin; pengunjung lain hanya melihat)
- **Detail per laporan** dalam tabel lengkap + baris total
- Responsif untuk HP dan desktop, tema kuning khas PLN

## Menjalankan Lokal

```bash
npm install        # atau: bun install
npm run db:push    # siapkan database SQLite
npm run dev        # jalankan di http://localhost:3000
```

Login admin dengan password awal `admin123`. Ubah lewat environment variable:

```bash
ADMIN_PASSWORD=password-anda
ADMIN_SECRET=rahasia-acak
DATABASE_URL=file:./db/custom.db
```

## Format Excel yang Didukung

Parser fleksibel — bekerja pada layout umum TUL III-09:

1. Baris kop laporan bebas (judul, unit, periode)
2. Baris **header** berisi kata kunci: `GOLONGAN`, `TARIF`, `PELANGGAN`, `LEMBAR`, `NILAI REKENING`, `UTS/SUSULAN`
3. Baris data per golongan tarif; baris `TOTAL` otomatis dilewati
4. Periode (bulan + tahun) dideteksi otomatis dari teks seperti `PERIODE BULAN: NOVEMBER 2026`

Contoh struktur:

| NO | GOLONGAN TARIF | JUMLAH PELANGGAN | LEMBAR REKENING | NILAI REKENING (RP) | UTS (RP) |
|----|----------------|------------------|-----------------|---------------------|----------|
| 1  | R1/TR 450 VA   | 12450            | 12450           | 846600000           | 0        |
| 2  | R1M 1300 VA    | 5410             | 5410            | 1433650000          | 12500000 |

## Push ke GitHub

```bash
git add .
git commit -m "Portal Laporan TUL III-09"
git remote add origin https://github.com/<username>/<repo>.git
git push -u origin main
```

## Deploy ke Vercel

1. Push repo ke GitHub (langkah di atas).
2. Buka [vercel.com/new](https://vercel.com/new), pilih repo ini.
3. Tambahkan Environment Variables:
   - `DATABASE_URL` = `file:/tmp/custom.db` (atau `file:./db/custom.db`)
   - `ADMIN_PASSWORD` = password admin Anda
   - `ADMIN_SECRET` = string acak panjang
4. Deploy.

> **Catatan penting**: aplikasi memakai SQLite (file). Di Vercel, file sistem bersifat sementara sehingga **data laporan bisa hilang saat redeploy**. Untuk pemakaian nyata jangka panjang, dua pilihan mudah:
> - Ganti `datasource db` di `prisma/schema.prisma` ke `provider = "postgresql"` dengan database gratis [Neon](https://neon.tech) atau [Supabase](https://supabase.com), lalu `npm run db:push` ulang — kode lain tidak perlu diubah; **atau**
> - Jalankan aplikasi sendiri di VPS/spek lokal dengan SQLite (tanpa perubahan apa pun).

## Struktur Kode

```
src/
  app/
    page.tsx                  # halaman utama (dashboard, login, upload)
    api/auth/                 # login, logout, cek sesi admin
    api/laporan/              # list, simpan, preview-parse, hapus, demo
  components/portal/          # header, dialog login/upload/detail, dashboard
  lib/
    parse-iii09.ts            # parser Excel TUL III-09 (deteksi kolom otomatis)
    auth.ts                   # token HMAC admin via cookie httpOnly
    format.ts                 # format Rupiah & tanggal Indonesia
prisma/schema.prisma          # model Laporan & LaporanBaris
```
