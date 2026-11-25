# Dashboard Evaluasi TUL III-09

Website evaluasi **Laporan Penjualan Tenaga Listrik (TUL III-09) AP2T Versi Pusat** — unggah file Excel bulanan, dashboard analisis langsung terbentuk dengan validasi otomatis.

![Stack](https://img.shields.io/badge/Next.js%2016-App%20Router-black) ![DB](https://img.shields.io/badge/Prisma-SQLite-yellow)

## Fitur

- **Unggah multi-file sekaligus** — sistem mengenali otomatis jenis tiap file:
  - **Laporan 1** (mutlak): kolom `1..12` — pelanggan, daya (VA), kWh (LWBP/WBP), kVarh, biaya beban/kWh/kVarh, jumlah Rp
  - **Laporan 2** (rata-rata & kumulatif): kolom `13..24` — VA/pelanggan, kWh/pelanggan, Rp/kWh, jam nyala, jumlah s/d akhir bulan
  - Bagian **LPB**, **PASCA-NORMAL**, **TOTAL** (judul "Versi Pusat …")
  - **EIS TUL III-07** (opsional) untuk rekonsiliasi & catatan LPB
- **Validasi internal otomatis**: TOTAL = LPB + PASCA di semua golongan & grand total (selisih Rp 0 = LULUS). Bila file TOTAL tidak diunggah, TOTAL dihitung otomatis.
- **Rekonsiliasi EIS ↔ III-09**: penetapan − pembatalan vs laporan III-09 (baris `TUL III-09 (HAL 1)` & `SELISIH`), kumulatif hal. 2 bulan lalu vs bulan ini, dan catatan LPB (penerimaan real token, saldo penerimaan di muka, penjualan LPB SKDIR 367).
- **Dashboard analisis**: 6 kartu KPI + delta bulan lalu & capaian target, sorotan evaluasi otomatis, komposisi pendapatan per golongan, 10 golongan teratas, LPB vs pascabayar, rata-rata per golongan, kumulatif tahun berjalan, tren antar bulan.
- **Tabel detail** 3 tab (Laporan 1 / Laporan 2 / EIS) + **ekspor CSV** dan **cetak PDF** (CSS print khusus).
- **Target pendapatan bulanan** (opsional) untuk evaluasi target vs realisasi.
- **Login admin**: unggah/hapus/target hanya admin; pengunjung lain hanya melihat. Password awal `admin123`.

## Menjalankan Lokal

```bash
npm install        # atau: bun install
npm run db:push    # siapkan database SQLite
npm run dev        # jalankan di http://localhost:3000
```

Variabel lingkungan (opsional):

```bash
ADMIN_PASSWORD=password-anda
ADMIN_SECRET=rahasia-acak
DATABASE_URL=file:./db/custom.db
```

## Cara Unggah

1. Login admin → **Unggah Excel**.
2. Pilih semua file laporan bulan berjalan sekaligus, contoh: `LAPORAN 1 AP2T LPB.xls`, `LAPORAN 1 AP2T PASCA-NORMAL.xls`, `LAPORAN 1 AP2T TOTAL.xls`, `LAPORAN 2 AP2T LPB.xls`, `LAPORAN 2 AP2T PASCA-NORMAL.xls`, `LAPORAN 2 AP2T TOTAL.xls`, plus opsional `EIS <BULAN> <TAHUN>.xls`.
3. Periksa pratinjau: periode, bagian terdeteksi, ringkasan angka, badge validasi, dan peringatan.
4. Simpan. Bila periode sudah ada, centang **Timpa data lama**.
5. Ulangi tiap bulan — kartu tren & delta antar bulan otomatis aktif setelah ≥ 2 periode.

## Cara Kerja Parser

- Titik acuan = **baris penomoran kolom** (`4=5+6` untuk Laporan 1, `13 = 3 : 2` untuk Laporan 2) sehingga posisi kolom tidak kaku.
- Baris dibaca: golongan detail (`S.1 / 450 VA`, `R.1M / 900 VA`, `L / TR …`), subtotal `JUMLAH S/R/B/I/P`, grand `JUMLAH`. Sub-baris `II/III` dilewati (nilainya sudah termasuk baris utama).
- Angka diterima dalam format Excel asli (teks berformat `1,234.5` maupun angka murni).
- Periode, unit (UP3), UID, pembukuan, dan status dibaca dari kop laporan.

## Deploy ke GitHub + Vercel

```bash
git init && git add . && git commit -m "Dashboard evaluasi TUL III-09"
git branch -M main
git remote add origin https://github.com/<user>/<repo>.git
git push -u origin main
```

Lalu di [vercel.com](https://vercel.com): **Import Project** → pilih repo → set environment variable `ADMIN_PASSWORD`, `ADMIN_SECRET`, `DATABASE_URL`.

> **Catatan SQLite di Vercel**: file SQLite pada serverless bisa ter-reset saat redeploy. Untuk pemakaian serius gunakan PostgreSQL (mis. Neon/Supabase) — cukup ganti `provider` di `prisma/schema.prisma` menjadi `"postgresql"` dan sesuaikan `DATABASE_URL`, lalu jalankan `prisma db push`.
>
> **Database di komputer sendiri**: jalankan `npm run build && npm start` (port 3000) di komputer/VPS yang online, lalu ekspos via reverse proxy (Caddy/nginx) atau Cloudflare Tunnel. Data tersimpan di satu file `db/*.db` — cukup backup file itu.
