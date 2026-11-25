# Dashboard Evaluasi TUL III-09

Website evaluasi **Laporan Penjualan Tenaga Listrik (TUL III-09) AP2T Versi Pusat** — unggah file Excel bulanan, dashboard analisis langsung terbentuk dengan validasi otomatis.

![Stack](https://img.shields.io/badge/Next.js%2016-App%20Router-black) ![DB](https://img.shields.io/badge/Prisma-Supabase%20PostgreSQL-blue)

## Fitur

- **Login layar penuh bergaya PLN** (navy + kuning) — admin maupun ULP masuk lewat satu pintu yang sama.
- **Manajemen pengguna oleh admin** — buat akun **ULP** (username, password, nama, unit ULP), aktifkan/nonaktifkan, reset password, hapus. Akun ULP dapat mengunggah laporan bulanan dan melihat dashboard; hanya admin dapat mengelola pengguna, target, dan menghapus laporan.
- **Unggah multi-file sekaligus** — sistem mengenali otomatis jenis tiap file:
  - **Laporan 1** (mutlak): kolom `1..12` — pelanggan, daya (VA), kWh (LWBP/WBP), kVarh, biaya beban/kWh/kVarh, jumlah Rp
  - **Laporan 2** (rata-rata & kumulatif): kolom `13..24` — VA/pelanggan, kWh/pelanggan, Rp/kWh, jam nyala, jumlah s/d akhir bulan
  - Bagian **LPB**, **PASCA-NORMAL**, **TOTAL** (judul "Versi Pusat …")
  - **EIS TUL III-07** (opsional) untuk rekonsiliasi & catatan LPB
- **Validasi internal otomatis**: TOTAL = LPB + PASCA di semua golongan & grand total (selisih Rp 0 = LULUS). Bila file TOTAL tidak diunggah, TOTAL dihitung otomatis.
- **Rekonsiliasi EIS ↔ III-09**: penetapan − pembatalan vs laporan III-09, kumulatif hal. 2 bulan lalu vs bulan ini, dan catatan LPB (penerimaan real token, saldo penerimaan di muka, penjualan LPB SKDIR 367).
- **Dashboard analisis**: 6 kartu KPI + delta bulan lalu & capaian target, sorotan evaluasi otomatis, komposisi pendapatan per golongan, 10 golongan teratas, LPB vs pascabayar, rata-rata per golongan, kumulatif tahun berjalan, tren antar bulan.
- **Tabel detail** 3 tab (Laporan 1 / Laporan 2 / EIS) + **ekspor CSV** dan **cetak PDF** (CSS print khusus). Audit unggahan: "Diunggah … oleh <nama>".
- **Target pendapatan bulanan** (opsional) untuk evaluasi target vs realisasi.
- **Status koneksi database** tampil di header & footer (PostgreSQL/Supabase).

## Akun Awal

| Username | Password  | Role  | Keterangan                                  |
| -------- | --------- | ----- | ------------------------------------------- |
| `admin`  | `admin123`| ADMIN | Dibuat otomatis saat login pertama          |
| `ulp`    | `ulp123`  | ULP   | Contoh akun ULP (dapat dihapus admin)       |

Ganti password `admin` segera lewat menu **Pengguna → Reset password**. Password admin juga bisa diset lewat variabel `ADMIN_PASSWORD` sebelum login pertama.

## Database: Supabase (PostgreSQL)

Aplikasi memakai **Prisma + PostgreSQL**. Production direkomendasikan **Supabase** (gratis, online, dikelola):

1. Buat project di [supabase.com](https://supabase.com) → **Project Settings → Database → Connection string → URI** (pakai pooler port `6543` untuk serverless).
2. Set `DATABASE_URL` di `.env` (lokal) atau environment variable hosting:

   ```bash
   DATABASE_URL="postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres"
   ```

3. Terapkan skema ke Supabase:

   ```bash
   bunx prisma db push
   ```

4. Jalankan aplikasi. Saat login pertama, akun `admin` dibuat otomatis (password dari `ADMIN_PASSWORD`, default `admin123`), lalu buat akun ULP lewat menu **Pengguna**.
5. Data lama yang sudah ada di sandbox bisa dipindah: arahkan `DATABASE_URL` ke Supabase lalu jalankan `bun scripts/import-oktober.ts` untuk impor ulang file Excel di folder `upload/`.

> Sandbox preview ini memakai **PostgreSQL lokal (embedded)** sebagai stand-in — provider dan skema identik dengan Supabase, sehingga berpindah hanya mengganti `DATABASE_URL`. Server PostgreSQL lokal otomatis dinyalakan ulang bersama dev server (lihat `src/instrumentation.ts`).

## Menjalankan Lokal

```bash
bun install        # atau: npm install
bun run db:push    # terapkan skema ke DATABASE_URL
bun run dev        # jalankan di http://localhost:3000
```

Variabel lingkungan (`.env`):

```bash
DATABASE_URL=postgresql://tul09:tul09_pass@127.0.0.1:5432/tul09
ADMIN_PASSWORD=admin123
ADMIN_SECRET=rahasia-acak
```

## Cara Unggah

1. Login (admin atau ULP) → **Unggah Excel**.
2. Pilih semua file laporan bulan berjalan sekaligus, contoh: `LAPORAN 1 AP2T LPB.xls`, `LAPORAN 1 AP2T PASCA-NORMAL.xls`, `LAPORAN 1 AP2T TOTAL.xls`, `LAPORAN 2 AP2T LPB.xls`, `LAPORAN 2 AP2T PASCA-NORMAL.xls`, `LAPORAN 2 AP2T TOTAL.xls`, plus opsional `EIS <BULAN> <TAHUN>.xls`.
3. Periksa pratinjau: periode, bagian terdeteksi, ringkasan angka, badge validasi, dan peringatan.
4. Simpan. Bila periode sudah ada, centang **Timpa data lama**.
5. Ulangi tiap bulan — kartu tren & delta antar bulan otomatis aktif setelah ≥ 2 periode.

## Cara Kerja Parser

- Titik acuan = **baris penomoran kolom** (`4=5+6` untuk Laporan 1, `13 = 3 : 2` untuk Laporan 2) sehingga posisi kolom tidak kaku.
- Baris dibaca: golongan detail (`S.1 / 450 VA`, `R.1M / 900 VA`, `L / TR …`), subtotal `JUMLAH S/R/B/I/P`, grand `JUMLAH`. Sub-baris `II/III` dilewati (nilainya sudah termasuk baris utama).
- Angka diterima dalam format Excel asli (teks berformat `1,234.5` maupun angka murni).
- Periode, unit (UP3), UID, pembukuan, dan status dibaca dari kop laporan.

## Skrip Bantu

- `bun scripts/pg-server.ts start|status|stop` — kelola PostgreSQL lokal.
- `bun scripts/import-oktober.ts` — impor semua Excel di `upload/` + buat akun awal.

## Deploy ke GitHub + Vercel

```bash
git init && git add . && git commit -m "Dashboard evaluasi TUL III-09 + Supabase + user ULP"
git branch -M main
git remote add origin https://github.com/<user>/<repo>.git
git push -u origin main
```

Lalu di [vercel.com](https://vercel.com): **Import Project** → pilih repo → set environment variable `DATABASE_URL` (Supabase), `ADMIN_PASSWORD`, `ADMIN_SECRET`.

> **Catatan**: di Vercel gunakan connection string **pooler Supabase (port 6543)**. Skema diterapkan sekali lewat `bunx prisma db push` dari komputer Anda.
>
> **Database di komputer sendiri (alternatif)**: jalankan `bun run build && bun run start` (port 3000) di komputer/VPS yang online, lalu ekspos via reverse proxy (Caddy/nginx) atau Cloudflare Tunnel. Bila memakai PostgreSQL lokal, backup dengan `pg_dump`.
