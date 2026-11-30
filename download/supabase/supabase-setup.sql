-- ============================================================================
--  SUPABASE SETUP — PORTAL LAPORAN TUL III-09 AP2T (PLN)
--  Jalankan SATU file ini di Supabase Dashboard > SQL Editor > New query > Run
--  Isi: 1) Skema tabel  2) Pengguna (admin & ULP)  3) Data laporan Oktober
--  Setelah ini, isi Environment Variable di Vercel:
--    DATABASE_URL = postgresql://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres
-- ============================================================================

-- =============================== BAGIAN 1: SKEMA ===============================

-- Bersihkan bila sudah pernah dibuat (aman untuk dijalankan ulang)
DROP TABLE IF EXISTS "EisBaris", "Eis", "Baris", "Bagian", "Laporan", "Target", "User" CASCADE;
DROP TYPE IF EXISTS "Role";

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN', 'UP3', 'ULP');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'ULP',
    "ulp" TEXT,
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Laporan" (
    "id" TEXT NOT NULL,
    "bulan" INTEGER NOT NULL,
    "tahun" INTEGER NOT NULL,
    "unit" TEXT NOT NULL,
    "uid" TEXT NOT NULL,
    "pembukuan" TEXT,
    "status" TEXT,
    "catatan" TEXT,
    "oleh" TEXT,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Laporan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Bagian" (
    "id" TEXT NOT NULL,
    "laporanId" TEXT NOT NULL,
    "jenis" TEXT NOT NULL,
    "tipe" TEXT NOT NULL,
    "sumber" TEXT NOT NULL,

    CONSTRAINT "Bagian_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Baris" (
    "id" TEXT NOT NULL,
    "bagianId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "kategori" TEXT,
    "jenisBaris" TEXT NOT NULL,
    "urutan" INTEGER NOT NULL,
    "pelanggan" DOUBLE PRECISION,
    "daya" DOUBLE PRECISION,
    "kwh" DOUBLE PRECISION,
    "kwhLwbp" DOUBLE PRECISION,
    "kwhWbp" DOUBLE PRECISION,
    "kvarh" DOUBLE PRECISION,
    "biayaBeban" DOUBLE PRECISION,
    "biayaKwh" DOUBLE PRECISION,
    "biayaKvarh" DOUBLE PRECISION,
    "ttlb" DOUBLE PRECISION,
    "jumlah" DOUBLE PRECISION,
    "vaPerPel" DOUBLE PRECISION,
    "kwhPerPel" DOUBLE PRECISION,
    "rpPerKwh" DOUBLE PRECISION,
    "jamNyala" DOUBLE PRECISION,
    "kwhYtd" DOUBLE PRECISION,
    "kvarhYtd" DOUBLE PRECISION,
    "bebanYtd" DOUBLE PRECISION,
    "kwhBiayaYtd" DOUBLE PRECISION,
    "kvarhBiayaYtd" DOUBLE PRECISION,
    "ttlbYtd" DOUBLE PRECISION,
    "jumlahYtd" DOUBLE PRECISION,
    "rpPerKwhYtd" DOUBLE PRECISION,

    CONSTRAINT "Baris_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Eis" (
    "id" TEXT NOT NULL,
    "laporanId" TEXT NOT NULL,
    "namaFile" TEXT NOT NULL,
    "iii07NormalPlg" DOUBLE PRECISION,
    "iii07NormalTot" DOUBLE PRECISION,
    "subTotal1Plg" DOUBLE PRECISION,
    "subTotal1Kwh" DOUBLE PRECISION,
    "subTotal1Tot" DOUBLE PRECISION,
    "subTotal2Plg" DOUBLE PRECISION,
    "subTotal2Kwh" DOUBLE PRECISION,
    "subTotal2Tot" DOUBLE PRECISION,
    "nettoPlg" DOUBLE PRECISION,
    "nettoKwh" DOUBLE PRECISION,
    "nettoTot" DOUBLE PRECISION,
    "iii09Hal1Plg" DOUBLE PRECISION,
    "iii09Hal1Kwh" DOUBLE PRECISION,
    "iii09Hal1Beban" DOUBLE PRECISION,
    "iii09Hal1KwhRp" DOUBLE PRECISION,
    "iii09Hal1KvarhRp" DOUBLE PRECISION,
    "iii09Hal1Tot" DOUBLE PRECISION,
    "selisihPlg" DOUBLE PRECISION,
    "selisihKwh" DOUBLE PRECISION,
    "selisihTot" DOUBLE PRECISION,
    "ytdLaluPlg" DOUBLE PRECISION,
    "ytdLaluKwh" DOUBLE PRECISION,
    "ytdLaluTot" DOUBLE PRECISION,
    "ytdIniPlg" DOUBLE PRECISION,
    "ytdIniKwh" DOUBLE PRECISION,
    "ytdIniTot" DOUBLE PRECISION,
    "penerimaanRealKwh" DOUBLE PRECISION,
    "penerimaanRealTot" DOUBLE PRECISION,
    "saldoDiMukaTot" DOUBLE PRECISION,
    "lpbSkdirTot" DOUBLE PRECISION,
    "tokenPpobTot" DOUBLE PRECISION,

    CONSTRAINT "Eis_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EisBaris" (
    "id" TEXT NOT NULL,
    "eisId" TEXT NOT NULL,
    "nomor" INTEGER NOT NULL,
    "keterangan" TEXT NOT NULL,
    "seksi" TEXT NOT NULL,
    "jmlPlg" DOUBLE PRECISION,
    "jmlDaya" DOUBLE PRECISION,
    "jmlKwh" DOUBLE PRECISION,
    "kelBkvarh" DOUBLE PRECISION,
    "rpBeban" DOUBLE PRECISION,
    "rpKwh" DOUBLE PRECISION,
    "rpKvarh" DOUBLE PRECISION,
    "rpPtl" DOUBLE PRECISION,

    CONSTRAINT "EisBaris_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Target" (
    "id" TEXT NOT NULL,
    "bulan" INTEGER NOT NULL,
    "tahun" INTEGER NOT NULL,
    "nilai" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "Target_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

-- CreateIndex
CREATE INDEX "User_role_idx" ON "User"("role");

-- CreateIndex
CREATE INDEX "Laporan_tahun_bulan_idx" ON "Laporan"("tahun", "bulan");

-- CreateIndex
CREATE UNIQUE INDEX "Laporan_tahun_bulan_unit_key" ON "Laporan"("tahun", "bulan", "unit");

-- CreateIndex
CREATE INDEX "Bagian_laporanId_idx" ON "Bagian"("laporanId");

-- CreateIndex
CREATE INDEX "Baris_bagianId_idx" ON "Baris"("bagianId");

-- CreateIndex
CREATE UNIQUE INDEX "Eis_laporanId_key" ON "Eis"("laporanId");

-- CreateIndex
CREATE INDEX "Eis_laporanId_idx" ON "Eis"("laporanId");

-- CreateIndex
CREATE INDEX "EisBaris_eisId_idx" ON "EisBaris"("eisId");

-- CreateIndex
CREATE UNIQUE INDEX "Target_bulan_tahun_key" ON "Target"("bulan", "tahun");

-- AddForeignKey
ALTER TABLE "Bagian" ADD CONSTRAINT "Bagian_laporanId_fkey" FOREIGN KEY ("laporanId") REFERENCES "Laporan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Baris" ADD CONSTRAINT "Baris_bagianId_fkey" FOREIGN KEY ("bagianId") REFERENCES "Bagian"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Eis" ADD CONSTRAINT "Eis_laporanId_fkey" FOREIGN KEY ("laporanId") REFERENCES "Laporan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EisBaris" ADD CONSTRAINT "EisBaris_eisId_fkey" FOREIGN KEY ("eisId") REFERENCES "Eis"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- =============================== BAGIAN 2: DATA ===============================

-- ============================================================
-- DATA PORTAL TUL III-09 (hasil dump database lokal)
-- Dibuat otomatis: 2026-11-25T13:28:00.610Z
-- ============================================================

-- ---------- PENGGUNA (password hash scrypt tetap valid) ----------
INSERT INTO "User" (id, username, "passwordHash", nama, role, ulp, aktif, "createdAt") VALUES
  ('cmww2tc7a0000rdjtlx0i801n', 'admin', '8fcf1e62ea62e5cbafe7b131168c2344:28fd0d9fde392c855bcc510ea48e86dd65fccf8290421d21eb38c620c4acd56e1711a8af96417941b9fbe800c8d29a7cee76bd2461a1ecbd56a74be5447c1171', 'Administrator', 'ADMIN', NULL, true, '2026-11-25T12:04:50.566Z'),
  ('cmww2tc850001rdjtxqgwoty6', 'ulp', 'e1592e2cf371155ef266828d88f67082:26de5e69ddc6add6472ba0f0cb43fe98f8efe397f0f35e0c02dc8f432932735ac94535647c985e999031dd7aabbf641c39244c98524a5c539adb547d25bfb323', 'Petugas ULP', 'ULP', 'ULP BANYUWANGI KOTA', true, '2026-11-25T12:04:50.597Z'),
  ('cmww33gn30000rdv7c43t7gcj', 'ulp2', '449b58ab2a059a29ffa3813dc4dab803:17f0f90991702850f52cf448d66cef01c7defd26fa41d25f4ef491055651f40ee40051bacd7bd2785554d40338db1ac4317ee5c373d4285841164345347f9b1d', 'Rina Wulandari', 'ULP', 'ULP GENTENG', true, '2026-11-25T12:12:42.879Z'),
  ('cmww5sag50000rdnuj4pt01pa', 'up3', '3d917d4c522ddcf3342b65eda8ca4568:53ceae30f68bc23b256a3d5f03cf1c00577465f9b04993f11eb7ca96f732434143d7f0dc470eba999f11d000e7052e63db6bc40ef3ba598501bb460f6f6b004d', 'Pengelola UP3', 'UP3', 'UP3 BANYUWANGI', true, '2026-11-25T13:28:00.485Z')
;

-- ---------- LAPORAN 10/2026 (UP3 BANYUWANGI) ----------
INSERT INTO "Laporan" (id, bulan, tahun, unit, uid, pembukuan, status, catatan, oleh, "uploadedAt") VALUES
  ('cmww38j2x0001rdv75cmf9aro', 10, 2026, 'UP3 BANYUWANGI', 'JAWA TIMUR', 'PLUS', 'Closing', NULL, 'Rina Wulandari', '2026-11-25T12:16:39.318Z');
INSERT INTO "Bagian" (id, "laporanId", jenis, tipe, sumber) VALUES
  ('cmww38j300002rdv7jl25mjd3', 'cmww38j2x0001rdv75cmf9aro', 'LPB', 'LAP1', 'upload');
INSERT INTO "Baris" ("id", "bagianId", "label", "kategori", "jenisBaris", "urutan", "pelanggan", "daya", "kwh", "kwhLwbp", "kwhWbp", "kvarh", "biayaBeban", "biayaKwh", "biayaKvarh", "ttlb", "jumlah", "vaPerPel", "kwhPerPel", "rpPerKwh", "jamNyala", "kwhYtd", "kvarhYtd", "bebanYtd", "kwhBiayaYtd", "kvarhBiayaYtd", "ttlbYtd", "jumlahYtd", "rpPerKwhYtd") VALUES
  ('cmww38j310003rdv7wcq7cezh', 'cmww38j300002rdv7jl25mjd3', 'S.1 / 450 VA I', 'S', 'detail', 0, 1216, 547200, 43545.2, 43545.2, 0, 0, 0, 14146264, 0, NULL, 14146264, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j310004rdv7p12a4d7z', 'cmww38j300002rdv7jl25mjd3', 'S.1 / 900 VA I', 'S', 'detail', 1, 4461, 4014900, 314605.73, 314605.73, 0, 0, 0, 143066938, 0, NULL, 143066938, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j310005rdv7l15jphn9', 'cmww38j300002rdv7jl25mjd3', 'S.1 / 1.300 VA', 'S', 'detail', 2, 1707, 2219100, 179789.27, 179789.27, 0, 0, 0, 126946347, 0, NULL, 126946347, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j310006rdv7ego4t6si', 'cmww38j300002rdv7jl25mjd3', 'S.1 / 2.200 VA', 'S', 'detail', 3, 1134, 2494800, 196070.4, 196070.4, 0, 0, 0, 148992000, 0, NULL, 148992000, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j310007rdv7ouqr1p0e', 'cmww38j300002rdv7jl25mjd3', 'S.1 / 3.500 VA s.d 200 kVA', 'S', 'detail', 4, 1399, 7266000, 523237.78, 523237.78, 0, 0, 0, 470537608, 0, NULL, 470537608, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j310008rdv7cyjcwyon', 'cmww38j300002rdv7jl25mjd3', 'S.2 / > 200 kVA s.d < 30.000 kVA', 'S', 'detail', 5, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j310009rdv7wryfu52a', 'cmww38j300002rdv7jl25mjd3', 'JUMLAH S', 'S', 'subtotal', 6, 9917, 16542000, 1257248.38, 1257248.38, 0, 0, 0, 903689157, 0, NULL, 903689157, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j31000ardv79b2nk73j', 'cmww38j300002rdv7jl25mjd3', 'R.1 / 450 VA I', 'R', 'detail', 7, 21238, 9557100, 1316084.19, 1316084.19, 0, 0, 0, 545496941, 0, NULL, 545496941, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j31000brdv7frocu524', 'cmww38j300002rdv7jl25mjd3', 'R.1 / 900 VA I', 'R', 'detail', 8, 68539, 61685100, 6785223.78, 6785223.78, 0, 0, 0, 4099942986, 0, NULL, 4099942986, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j31000crdv7phbdgyy1', 'cmww38j300002rdv7jl25mjd3', 'R.1M / 900 VA I', 'R', 'detail', 9, 180258, 162232200, 14349255.47, 14349255.47, 0, 0, 0, 19358700161, 0, NULL, 19358700161, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j31000drdv70e67qs4l', 'cmww38j300002rdv7jl25mjd3', 'R.1 / 1.300 VA', 'R', 'detail', 10, 40266, 52345800, 4622406.84, 4622406.84, 0, 0, 0, 6666217823, 0, NULL, 6666217823, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j31000erdv7cg7fedrw', 'cmww38j300002rdv7jl25mjd3', 'R.1 / 2.200 VA', 'R', 'detail', 11, 18181, 39998200, 3265500.33, 3265500.33, 0, 0, 0, 4712999164, 0, NULL, 4712999164, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j31000frdv7sk1n2bul', 'cmww38j300002rdv7jl25mjd3', 'R.2 / 3.500 VA s.d 5.500 VA', 'R', 'detail', 12, 8814, 40652100, 2168488.49, 2168488.49, 0, 0, 0, 3683336305, 0, NULL, 3683336305, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j31000grdv7jtko33uq', 'cmww38j300002rdv7jl25mjd3', 'R.3 / 6.600 VA s.d 200 kVA I', 'R', 'detail', 13, 374, 3200000, 196619.57, 196619.57, 0, 0, 0, 333309991, 0, NULL, 333309991, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j31000hrdv72yoc3zcr', 'cmww38j300002rdv7jl25mjd3', 'R.3 / > 200 kVA s.d < 30.000 kVA I', 'R', 'detail', 14, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j31000irdv7prt8bbzx', 'cmww38j300002rdv7jl25mjd3', 'JUMLAH R', 'R', 'subtotal', 15, 337670, 369670500, 32703578.67, 32703578.67, 0, 0, 0, 39400003371, 0, NULL, 39400003371, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j31000jrdv7xe416db5', 'cmww38j300002rdv7jl25mjd3', 'B.1 / 450 VA I', 'B', 'detail', 16, 2037, 916650, 107884.08, 107884.08, 0, 0, 0, 57643173, 0, NULL, 57643173, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j31000krdv7t7r9ceut', 'cmww38j300002rdv7jl25mjd3', 'B.1 / 900 VA I', 'B', 'detail', 17, 8725, 7852500, 1123775.22, 1123775.22, 0, 0, 0, 707294174, 0, NULL, 707294174, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j31000lrdv7mynkdctn', 'cmww38j300002rdv7jl25mjd3', 'B.1 / 1.300 VA', 'B', 'detail', 18, 17162, 22310600, 2238075.05, 2238075.05, 0, 0, 0, 2155795703, 0, NULL, 2155795703, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j31000mrdv75xrruh80', 'cmww38j300002rdv7jl25mjd3', 'B.1 / 2.200 VA s.d 5.500 VA', 'B', 'detail', 19, 43776, 190635700, 9036859.9, 9036859.9, 0, 0, 0, 9930452514, 0, NULL, 9930452514, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j31000nrdv7n1x6k75h', 'cmww38j300002rdv7jl25mjd3', 'B.2 / 6.600 VA s.d 200 kVA I', 'B', 'detail', 20, 1731, 20435100, 1196425.85, 1196425.85, 0, 0, 0, 1720946065, 0, NULL, 1720946065, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j31000ordv7z1c1b0ds', 'cmww38j300002rdv7jl25mjd3', 'B.3 / > 200 kVA s.d <30.000 kVA', 'B', 'detail', 21, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j31000prdv7oxrcaeqb', 'cmww38j300002rdv7jl25mjd3', 'B.3 / 30.000 kVA keatas', 'B', 'detail', 22, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j31000qrdv7lgh8hpb7', 'cmww38j300002rdv7jl25mjd3', 'JUMLAH B', 'B', 'subtotal', 23, 73431, 242150550, 13703020.1, 13703020.1, 0, 0, 0, 14572131629, 0, NULL, 14572131629, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j31000rrdv7478iiiaz', 'cmww38j300002rdv7jl25mjd3', 'I.1 / 450 VA I', 'I', 'detail', 24, 1, 450, 100.1, 100.1, 0, 0, 0, 48543, 0, NULL, 48543, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL);
INSERT INTO "Baris" ("id", "bagianId", "label", "kategori", "jenisBaris", "urutan", "pelanggan", "daya", "kwh", "kwhLwbp", "kwhWbp", "kvarh", "biayaBeban", "biayaKwh", "biayaKvarh", "ttlb", "jumlah", "vaPerPel", "kwhPerPel", "rpPerKwh", "jamNyala", "kwhYtd", "kvarhYtd", "bebanYtd", "kwhBiayaYtd", "kvarhBiayaYtd", "ttlbYtd", "jumlahYtd", "rpPerKwhYtd") VALUES
  ('cmww38j31000srdv7fvxi1tbk', 'cmww38j300002rdv7jl25mjd3', 'I.1 / 900 VA I', 'I', 'detail', 25, 4, 3600, 218.7, 218.7, 0, 0, 0, 131065, 0, NULL, 131065, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j31000trdv77bg62dlw', 'cmww38j300002rdv7jl25mjd3', 'I.1 / 1.300 VA', 'I', 'detail', 26, 22, 28600, 1769.78, 1769.78, 0, 0, 0, 1645612, 0, NULL, 1645612, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j31000urdv7r2s5igin', 'cmww38j300002rdv7jl25mjd3', 'I.1 / 2.200 VA', 'I', 'detail', 27, 18, 39600, 2721.9, 2721.9, 0, 0, 0, 2611634, 0, NULL, 2611634, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j31000vrdv70wqxtlyu', 'cmww38j300002rdv7jl25mjd3', 'I.1 / 3.500 s.d 14 kVA', 'I', 'detail', 28, 105, 761100, 48033.91, 48033.91, 0, 0, 0, 53291067, 0, NULL, 53291067, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j31000wrdv7gorca4wu', 'cmww38j300002rdv7jl25mjd3', 'I.2 / > 14 kVA s.d 200 kVA', 'I', 'detail', 29, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j31000xrdv7n15ebsmk', 'cmww38j300002rdv7jl25mjd3', 'I.3 / > 200 kVA', 'I', 'detail', 30, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j31000yrdv7kxlr20z7', 'cmww38j300002rdv7jl25mjd3', 'I.4 / 30.000 kVA keatas', 'I', 'detail', 31, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j31000zrdv7h0pedx4d', 'cmww38j300002rdv7jl25mjd3', 'JUMLAH I', 'I', 'subtotal', 32, 150, 833350, 52844.39, 52844.39, 0, 0, 0, 57727921, 0, NULL, 57727921, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j310010rdv7f1kbebxg', 'cmww38j300002rdv7jl25mjd3', 'P.1 / 450 VA', 'P', 'detail', 33, 23, 10350, 452.6, 452.6, 0, 0, 0, 310000, 0, NULL, 310000, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j310011rdv7f6vy9jg1', 'cmww38j300002rdv7jl25mjd3', 'P.1 / 900 VA', 'P', 'detail', 34, 191, 171900, 8431.37, 8431.37, 0, 0, 0, 6355000, 0, NULL, 6355000, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j310012rdv7pywix7b3', 'cmww38j300002rdv7jl25mjd3', 'P.1 / 1.300 VA', 'P', 'detail', 35, 156, 202800, 13080.34, 13080.34, 0, 0, 0, 13382816, 0, NULL, 13382816, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j310013rdv7b3vbvbic', 'cmww38j300002rdv7jl25mjd3', 'P.1 / 2.200 VA s.d 5.500 VA', 'P', 'detail', 36, 431, 1842900, 146355.15, 146355.15, 0, 0, 0, 157425000, 0, NULL, 157425000, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j310014rdv7x90igot2', 'cmww38j300002rdv7jl25mjd3', 'P.1 / 6.600 VA s.d 200 kVA I', 'P', 'detail', 37, 116, 1625800, 162098.34, 162098.34, 0, 0, 0, 275375000, 0, NULL, 275375000, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j310015rdv7lktzn0ut', 'cmww38j300002rdv7jl25mjd3', 'P.2 / > 200 kVA', 'P', 'detail', 38, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j310016rdv7bd1jv73u', 'cmww38j300002rdv7jl25mjd3', 'P.3', 'P', 'detail', 39, 520, 875450, 44095.66, 44095.66, 0, 0, 0, 74640000, 0, NULL, 74640000, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j310017rdv7j593mp5r', 'cmww38j300002rdv7jl25mjd3', 'JUMLAH P', 'P', 'subtotal', 40, 1437, 4729200, 374513.46, 374513.46, 0, 0, 0, 527487816, 0, NULL, 527487816, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j310018rdv7ax8jbgkv', 'cmww38j300002rdv7jl25mjd3', 'T / TM > 200 kVA s.d <30.000 kVA', 'T', 'detail', 41, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j310019rdv7y8br0l9w', 'cmww38j300002rdv7jl25mjd3', 'T / TT 30.000 kVA keatas', 'T', 'detail', 42, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j31001ardv7adnyouw8', 'cmww38j300002rdv7jl25mjd3', 'C / TR s.d 200 kVA', 'C', 'detail', 43, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j32001brdv73gdj6e06', 'cmww38j300002rdv7jl25mjd3', 'C / TM > 200 kVA s.d <30.000 kVA', 'C', 'detail', 44, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j32001crdv7bk7jwgyv', 'cmww38j300002rdv7jl25mjd3', 'C / TT 30.000 kVA keatas', 'C', 'detail', 45, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j32001drdv7lxulj22q', 'cmww38j300002rdv7jl25mjd3', 'L / TR s.d 200 kVA', 'L', 'detail', 46, 128, 699800, 25722, 25722, 0, 0, 0, 40040879, 0, NULL, 40040879, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j32001erdv7qx5olwbi', 'cmww38j300002rdv7jl25mjd3', 'L / TM > 200 kVA s.d <30.000 kVA', 'L', 'detail', 47, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j32001frdv7wn804phm', 'cmww38j300002rdv7jl25mjd3', 'L / TT 30.000 kVA keatas', 'L', 'detail', 48, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j32001grdv7ie35qjik', 'cmww38j300002rdv7jl25mjd3', 'JUMLAH', NULL, 'total', 49, 422733, 634625400, 48116927, 48116927, 0, 0, 0, 55501080773, 0, NULL, 55501080773, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL);
INSERT INTO "Bagian" (id, "laporanId", jenis, tipe, sumber) VALUES
  ('cmww38j32001hrdv75s1kd5z6', 'cmww38j2x0001rdv75cmf9aro', 'PASCA', 'LAP1', 'upload');
INSERT INTO "Baris" ("id", "bagianId", "label", "kategori", "jenisBaris", "urutan", "pelanggan", "daya", "kwh", "kwhLwbp", "kwhWbp", "kvarh", "biayaBeban", "biayaKwh", "biayaKvarh", "ttlb", "jumlah", "vaPerPel", "kwhPerPel", "rpPerKwh", "jamNyala", "kwhYtd", "kvarhYtd", "bebanYtd", "kwhBiayaYtd", "kvarhBiayaYtd", "ttlbYtd", "jumlahYtd", "rpPerKwhYtd") VALUES
  ('cmww38j32001irdv7v3isdka7', 'cmww38j32001hrdv75s1kd5z6', 'S.1 / 450 VA I', 'S', 'detail', 0, 1408, 633600, 258278, 227323, 0, 0, 12654000, 63276025, 0, NULL, 85539005, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j32001jrdv7gbl5zso8', 'cmww38j32001hrdv75s1kd5z6', 'S.1 / 900 VA I', 'S', 'detail', 1, 2614, 2352600, 563351, 386715, 0, 0, 51390150, 102827740, 0, NULL, 213094200, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j32001krdv7w212p7ni', 'cmww38j32001hrdv75s1kd5z6', 'S.1 / 1.300 VA', 'S', 'detail', 2, 991, 1288300, 167936, 167936, 0, 0, 1379976, 119323238, 0, NULL, 120703214, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j32001lrdv7fc6yx363', 'cmww38j32001hrdv75s1kd5z6', 'S.1 / 2.200 VA', 'S', 'detail', 3, 943, 2074600, 237440, 237440, 0, 0, 13050, 180346749, 0, NULL, 180359799, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j32001mrdv7ojt4bl0q', 'cmww38j32001hrdv75s1kd5z6', 'S.1 / 3.500 VA s.d 200 kVA', 'S', 'detail', 4, 1334, 16084900, 2079820, 2079820, 0, 0, 0, 1871639760, 0, NULL, 1871639760, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j32001nrdv7onfttgb9', 'cmww38j32001hrdv75s1kd5z6', 'S.2 / > 200 kVA s.d < 30.000 kVA', 'S', 'detail', 5, 9, 6095000, 931686, 792485, 139201, 8791, 0, 822651915, 8131675, NULL, 830783590, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j32001ordv7bbxx9loe', 'cmww38j32001hrdv75s1kd5z6', 'JUMLAH S', 'S', 'subtotal', 6, 7299, 28529000, 4238511, 4099310, 139201, 8791, 65437176, 3228550717, 8131675, NULL, 3302119568, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j32001prdv7ltjwuquz', 'cmww38j32001hrdv75s1kd5z6', 'R.1 / 450 VA I', 'R', 'detail', 7, 99690, 44860500, 8265321, 2798161, 0, 0, 493850445, 493902798, 0, NULL, 3378902988, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j32001qrdv7r5u4mrxd', 'cmww38j32001hrdv75s1kd5z6', 'R.1 / 900 VA I', 'R', 'detail', 8, 34997, 31497300, 4385630, 686377, 0, 0, 629622690, 196433228, 0, NULL, 2594520309, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j32001rrdv7plohhp0p', 'cmww38j32001hrdv75s1kd5z6', 'R.1M / 900 VA I', 'R', 'detail', 9, 89415, 80473500, 10318622, 10318622, 0, 0, 122565, 13963039961, 0, NULL, 13963162526, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j32001srdv7i2qothu3', 'cmww38j32001hrdv75s1kd5z6', 'R.1 / 1.300 VA', 'R', 'detail', 10, 9373, 12184900, 1697269, 1697269, 0, 0, 51060, 2453073273, 0, NULL, 2453124333, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j32001trdv7qfj6ot3f', 'cmww38j32001hrdv75s1kd5z6', 'R.1 / 2.200 VA', 'R', 'detail', 11, 4622, 10168400, 1290072, 1290072, 0, 0, 32265, 1864217607, 0, NULL, 1864249872, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j32001urdv7i4ybe70c', 'cmww38j32001hrdv75s1kd5z6', 'R.2 / 3.500 VA s.d 5.500 VA', 'R', 'detail', 12, 1344, 5879700, 721275, 721275, 0, 0, 7590, 1225296209, 0, NULL, 1225303799, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j32001vrdv7d9fhjvy6', 'cmww38j32001hrdv75s1kd5z6', 'R.3 / 6.600 VA s.d 200 kVA I', 'R', 'detail', 13, 276, 4142400, 473474, 473474, 0, 0, 0, 804683271, 0, NULL, 804683271, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j32001wrdv7svvzxyu4', 'cmww38j32001hrdv75s1kd5z6', 'R.3 / > 200 kVA s.d < 30.000 kVA I', 'R', 'detail', 14, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j32001xrdv7abvae8s7', 'cmww38j32001hrdv75s1kd5z6', 'JUMLAH R', 'R', 'subtotal', 15, 239717, 189206700, 27151663, 27151663, 0, 0, 1123686615, 25160260483, 0, NULL, 26283947098, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j32001yrdv7n4ordjju', 'cmww38j32001hrdv75s1kd5z6', 'B.1 / 450 VA I', 'B', 'detail', 16, 7836, 3526200, 632237, 222401, 0, 0, 83553075, 58812882, 0, NULL, 314497077, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j32001zrdv7kysdtu36', 'cmww38j32001hrdv75s1kd5z6', 'B.1 / 900 VA I', 'B', 'detail', 17, 1230, 1107000, 174552, 105151, 0, 0, 29250661, 44220108, 0, NULL, 105737012, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j320020rdv7ljjzggmh', 'cmww38j32001hrdv75s1kd5z6', 'B.1 / 1.300 VA', 'B', 'detail', 18, 906, 1177800, 179797, 179797, 0, 0, 64643, 174175965, 0, NULL, 174240608, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j320021rdv7yqn1xula', 'cmww38j32001hrdv75s1kd5z6', 'B.1 / 2.200 VA s.d 5.500 VA', 'B', 'detail', 19, 1394, 4760500, 667323, 667323, 0, 0, 18285, 733845150, 0, NULL, 733863435, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j320022rdv7vv1bsvbr', 'cmww38j32001hrdv75s1kd5z6', 'B.2 / 6.600 VA s.d 200 kVA I', 'B', 'detail', 20, 2622, 61622200, 8323002, 8323002, 0, 0, 0, 12024241165, 0, NULL, 12024241165, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j320023rdv7lpixa4tj', 'cmww38j32001hrdv75s1kd5z6', 'B.3 / > 200 kVA s.d <30.000 kVA', 'B', 'detail', 21, 21, 13685000, 1921272, 1586882, 334390, 9307, 0, 2163192348, 10374885, NULL, 2173567233, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j320024rdv79e6enfy3', 'cmww38j32001hrdv75s1kd5z6', 'B.3 / 30.000 kVA keatas', 'B', 'detail', 22, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j320025rdv7idoh3yer', 'cmww38j32001hrdv75s1kd5z6', 'JUMLAH B', 'B', 'subtotal', 23, 14009, 85878700, 11898183, 11563793, 334390, 9307, 112886664, 15402884981, 10374885, NULL, 15526146530, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j320026rdv7e0tmk79f', 'cmww38j32001hrdv75s1kd5z6', 'I.1 / 450 VA I', 'I', 'detail', 24, 3, 1350, 240, 78, 0, 0, 35100, 12480, 0, NULL, 111570, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL);
INSERT INTO "Baris" ("id", "bagianId", "label", "kategori", "jenisBaris", "urutan", "pelanggan", "daya", "kwh", "kwhLwbp", "kwhWbp", "kvarh", "biayaBeban", "biayaKwh", "biayaKvarh", "ttlb", "jumlah", "vaPerPel", "kwhPerPel", "rpPerKwh", "jamNyala", "kwhYtd", "kvarhYtd", "bebanYtd", "kwhBiayaYtd", "kvarhBiayaYtd", "ttlbYtd", "jumlahYtd", "rpPerKwhYtd") VALUES
  ('cmww38j330027rdv74ouqn8bf', 'cmww38j32001hrdv75s1kd5z6', 'I.1 / 900 VA I', 'I', 'detail', 25, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j330028rdv7kxf4ipt5', 'cmww38j32001hrdv75s1kd5z6', 'I.1 / 1.300 VA', 'I', 'detail', 26, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j330029rdv7ktrvdsmx', 'cmww38j32001hrdv75s1kd5z6', 'I.1 / 2.200 VA', 'I', 'detail', 27, 2, 4400, 347, 347, 0, 0, 0, 333120, 0, NULL, 333120, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j33002ardv7w9a3fvey', 'cmww38j32001hrdv75s1kd5z6', 'I.1 / 3.500 s.d 14 kVA', 'I', 'detail', 28, 22, 216400, 17458, 17458, 0, 0, 0, 19413296, 0, NULL, 19413296, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j33002brdv7fwvjtfh5', 'cmww38j32001hrdv75s1kd5z6', 'I.2 / > 14 kVA s.d 200 kVA', 'I', 'detail', 29, 620, 85959500, 12684619, 10880425, 1804194, 159347, 0, 13209733590, 168429779, NULL, 13378163369, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j33002crdv7z9lfqtqc', 'cmww38j32001hrdv75s1kd5z6', 'I.3 / > 200 kVA', 'I', 'detail', 30, 76, 93725000, 17233120, 14641775, 2591345, 33022, 0, 19208111867, 36810944, NULL, 19244922811, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j33002drdv7795xi64t', 'cmww38j32001hrdv75s1kd5z6', 'I.4 / 30.000 kVA keatas', 'I', 'detail', 31, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j33002erdv7k087lrt5', 'cmww38j32001hrdv75s1kd5z6', 'JUMLAH I', 'I', 'subtotal', 32, 723, 179906650, 29935784, 25540245, 4395539, 192369, 35100, 32437668343, 205240723, NULL, 32642944166, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j33002frdv7waa0z5tv', 'cmww38j32001hrdv75s1kd5z6', 'P.1 / 450 VA', 'P', 'detail', 33, 30, 13500, 1593, 1593, 0, 0, 270000, 915975, 0, NULL, 1185975, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j33002grdv7gflmfreu', 'cmww38j32001hrdv75s1kd5z6', 'P.1 / 900 VA', 'P', 'detail', 34, 82, 73800, 8321, 8321, 0, 0, 1815480, 4992600, 0, NULL, 6808080, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j33002hrdv7udgxti4p', 'cmww38j32001hrdv75s1kd5z6', 'P.1 / 1.300 VA', 'P', 'detail', 35, 85, 110500, 14000, 14000, 0, 0, 0, 14686000, 0, NULL, 14686000, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j33002irdv7j3h4l6zh', 'cmww38j32001hrdv75s1kd5z6', 'P.1 / 2.200 VA s.d 5.500 VA', 'P', 'detail', 36, 319, 1209800, 186212, 186212, 0, 0, 0, 200355040, 0, NULL, 200355040, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j33002jrdv7hrhzfclj', 'cmww38j32001hrdv75s1kd5z6', 'P.1 / 6.600 VA s.d 200 kVA I', 'P', 'detail', 37, 265, 7897000, 1002104, 1002104, 0, 0, 0, 1703105820, 0, NULL, 1703105820, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j33002krdv776px9flp', 'cmww38j32001hrdv75s1kd5z6', 'P.2 / > 200 kVA', 'P', 'detail', 38, 3, 825000, 88823, 71138, 17685, 0, 0, 138197659, 0, NULL, 138197659, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j33002lrdv7fujxxe5p', 'cmww38j32001hrdv75s1kd5z6', 'P.3', 'P', 'detail', 39, 1862, 6039875, 1009692, 1009692, 0, 0, 0, 1716001907, 0, NULL, 1716001907, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j33002mrdv720sdkx8m', 'cmww38j32001hrdv75s1kd5z6', 'JUMLAH P', 'P', 'subtotal', 40, 2646, 16169475, 2310745, 2293060, 17685, 0, 2085480, 3778255001, 0, NULL, 3780340481, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j33002nrdv7ty134lru', 'cmww38j32001hrdv75s1kd5z6', 'T / TM > 200 kVA s.d <30.000 kVA', 'T', 'detail', 41, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j33002ordv7v27m3lgn', 'cmww38j32001hrdv75s1kd5z6', 'T / TT 30.000 kVA keatas', 'T', 'detail', 42, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j33002prdv7piszt8xx', 'cmww38j32001hrdv75s1kd5z6', 'C / TR s.d 200 kVA', 'C', 'detail', 43, 12, 270700, 812, 706, 106, 0, 0, 1165840, 0, NULL, 1165840, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j33002qrdv7nuo0gvcr', 'cmww38j32001hrdv75s1kd5z6', 'C / TM > 200 kVA s.d <30.000 kVA', 'C', 'detail', 44, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j33002rrdv7lyu6dnwg', 'cmww38j32001hrdv75s1kd5z6', 'C / TT 30.000 kVA keatas', 'C', 'detail', 45, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j33002srdv70vt72xej', 'cmww38j32001hrdv75s1kd5z6', 'L / TR s.d 200 kVA', 'L', 'detail', 46, 1, 23000, 63851.782, 63851.782, 0, 0, 0, 131770377, 0, NULL, 131770377, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j33002trdv7socoiwpn', 'cmww38j32001hrdv75s1kd5z6', 'L / TM > 200 kVA s.d <30.000 kVA', 'L', 'detail', 47, 0, 0, 0, 0, 0, 480, 0, 0, 907776, NULL, 907776, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j33002urdv7bdpq54yp', 'cmww38j32001hrdv75s1kd5z6', 'L / TT 30.000 kVA keatas', 'L', 'detail', 48, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j33002vrdv7ub6hblkl', 'cmww38j32001hrdv75s1kd5z6', 'JUMLAH', NULL, 'total', 49, 264407, 499984225, 75599549.782, 70712628.782, 4886921, 210947, 1304131035, 80140555742, 224655059, NULL, 81669341836, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL);
INSERT INTO "Bagian" (id, "laporanId", jenis, tipe, sumber) VALUES
  ('cmww38j33002wrdv7kjktqsdb', 'cmww38j2x0001rdv75cmf9aro', 'TOTAL', 'LAP1', 'upload');
INSERT INTO "Baris" ("id", "bagianId", "label", "kategori", "jenisBaris", "urutan", "pelanggan", "daya", "kwh", "kwhLwbp", "kwhWbp", "kvarh", "biayaBeban", "biayaKwh", "biayaKvarh", "ttlb", "jumlah", "vaPerPel", "kwhPerPel", "rpPerKwh", "jamNyala", "kwhYtd", "kvarhYtd", "bebanYtd", "kwhBiayaYtd", "kvarhBiayaYtd", "ttlbYtd", "jumlahYtd", "rpPerKwhYtd") VALUES
  ('cmww38j33002xrdv7utv4ik87', 'cmww38j33002wrdv7kjktqsdb', 'S.1 / 450 VA I', 'S', 'detail', 0, 2624, 1180800, 301823.2, 270868.2, 0, 0, 12654000, 77422289, 0, NULL, 99685269, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j33002yrdv7t3t1xhlp', 'cmww38j33002wrdv7kjktqsdb', 'S.1 / 900 VA I', 'S', 'detail', 1, 7075, 6367500, 877956.73, 701320.73, 0, 0, 51390150, 245894678, 0, NULL, 356161138, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j33002zrdv7b5lnmhox', 'cmww38j33002wrdv7kjktqsdb', 'S.1 / 1.300 VA', 'S', 'detail', 2, 2698, 3507400, 347725.27, 347725.27, 0, 0, 1379976, 246269585, 0, NULL, 247649561, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j330030rdv7l6us17de', 'cmww38j33002wrdv7kjktqsdb', 'S.1 / 2.200 VA', 'S', 'detail', 3, 2077, 4569400, 433510.4, 433510.4, 0, 0, 13050, 329338749, 0, NULL, 329351799, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j330031rdv76hnxhf58', 'cmww38j33002wrdv7kjktqsdb', 'S.1 / 3.500 VA s.d 200 kVA', 'S', 'detail', 4, 2733, 23350900, 2603057.78, 2603057.78, 0, 0, 0, 2342177368, 0, NULL, 2342177368, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j340032rdv77shay5kx', 'cmww38j33002wrdv7kjktqsdb', 'S.2 / > 200 kVA s.d < 30.000 kVA', 'S', 'detail', 5, 9, 6095000, 931686, 792485, 139201, 8791, 0, 822651915, 8131675, NULL, 830783590, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j340033rdv7s7nvtwq6', 'cmww38j33002wrdv7kjktqsdb', 'JUMLAH S', 'S', 'subtotal', 6, 17216, 45071000, 5495759.38, 5356558.38, 139201, 8791, 65437176, 4132239874, 8131675, NULL, 4205808725, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j340034rdv7w8s4snev', 'cmww38j33002wrdv7kjktqsdb', 'R.1 / 450 VA I', 'R', 'detail', 7, 120928, 54417600, 9581405.19, 4114245.19, 0, 0, 493850445, 1039399739, 0, NULL, 3924399929, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j340035rdv70qncb1xf', 'cmww38j33002wrdv7kjktqsdb', 'R.1 / 900 VA I', 'R', 'detail', 8, 103536, 93182400, 11170853.78, 7471600.78, 0, 0, 629622690, 4296376214, 0, NULL, 6694463295, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j340036rdv7q3e3o6qd', 'cmww38j33002wrdv7kjktqsdb', 'R.1M / 900 VA I', 'R', 'detail', 9, 269673, 242705700, 24667877.47, 24667877.47, 0, 0, 122565, 33321740122, 0, NULL, 33321862687, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j340037rdv7u4ff5mgl', 'cmww38j33002wrdv7kjktqsdb', 'R.1 / 1.300 VA', 'R', 'detail', 10, 49639, 64530700, 6319675.84, 6319675.84, 0, 0, 51060, 9119291096, 0, NULL, 9119342156, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j340038rdv7fy8gap4m', 'cmww38j33002wrdv7kjktqsdb', 'R.1 / 2.200 VA', 'R', 'detail', 11, 22803, 50166600, 4555572.33, 4555572.33, 0, 0, 32265, 6577216771, 0, NULL, 6577249036, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j340039rdv74qh9ql8p', 'cmww38j33002wrdv7kjktqsdb', 'R.2 / 3.500 VA s.d 5.500 VA', 'R', 'detail', 12, 10158, 46531800, 2889763.49, 2889763.49, 0, 0, 7590, 4908632514, 0, NULL, 4908640104, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j34003ardv7jshywi0v', 'cmww38j33002wrdv7kjktqsdb', 'R.3 / 6.600 VA s.d 200 kVA I', 'R', 'detail', 13, 650, 7342400, 670093.57, 670093.57, 0, 0, 0, 1137993262, 0, NULL, 1137993262, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j34003brdv7r88h7vuz', 'cmww38j33002wrdv7kjktqsdb', 'R.3 / > 200 kVA s.d < 30.000 kVA I', 'R', 'detail', 14, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j34003crdv7grfy84qc', 'cmww38j33002wrdv7kjktqsdb', 'JUMLAH R', 'R', 'subtotal', 15, 577387, 558877200, 59855241.67, 59855241.67, 0, 0, 1123686615, 64560263854, 0, NULL, 65683950469, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j34003drdv7vnqerqhv', 'cmww38j33002wrdv7kjktqsdb', 'B.1 / 450 VA I', 'B', 'detail', 16, 9873, 4442850, 740121.08, 330285.08, 0, 0, 83553075, 116456055, 0, NULL, 372140250, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j34003erdv7dvbmrnuk', 'cmww38j33002wrdv7kjktqsdb', 'B.1 / 900 VA I', 'B', 'detail', 17, 9955, 8959500, 1298327.22, 1228926.22, 0, 0, 29250661, 751514282, 0, NULL, 813031186, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j34003frdv7eqtm3ice', 'cmww38j33002wrdv7kjktqsdb', 'B.1 / 1.300 VA', 'B', 'detail', 18, 18068, 23488400, 2417872.05, 2417872.05, 0, 0, 64643, 2329971668, 0, NULL, 2330036311, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j34003grdv7vkldlskq', 'cmww38j33002wrdv7kjktqsdb', 'B.1 / 2.200 VA s.d 5.500 VA', 'B', 'detail', 19, 45170, 195396200, 9704182.9, 9704182.9, 0, 0, 18285, 10664297664, 0, NULL, 10664315949, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j34003hrdv7x58xrgnd', 'cmww38j33002wrdv7kjktqsdb', 'B.2 / 6.600 VA s.d 200 kVA I', 'B', 'detail', 20, 4353, 82057300, 9519427.85, 9519427.85, 0, 0, 0, 13745187230, 0, NULL, 13745187230, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j34003irdv7nnmijqtz', 'cmww38j33002wrdv7kjktqsdb', 'B.3 / > 200 kVA s.d <30.000 kVA', 'B', 'detail', 21, 21, 13685000, 1921272, 1586882, 334390, 9307, 0, 2163192348, 10374885, NULL, 2173567233, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j34003jrdv7m98qdyrw', 'cmww38j33002wrdv7kjktqsdb', 'B.3 / 30.000 kVA keatas', 'B', 'detail', 22, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j34003krdv7h51r74yv', 'cmww38j33002wrdv7kjktqsdb', 'JUMLAH B', 'B', 'subtotal', 23, 87440, 328029250, 25601203.1, 25266813.1, 334390, 9307, 112886664, 29975016610, 10374885, NULL, 30098278159, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j34003lrdv7nkxehg9p', 'cmww38j33002wrdv7kjktqsdb', 'I.1 / 450 VA I', 'I', 'detail', 24, 4, 1800, 340.1, 178.1, 0, 0, 35100, 61023, 0, NULL, 160113, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL);
INSERT INTO "Baris" ("id", "bagianId", "label", "kategori", "jenisBaris", "urutan", "pelanggan", "daya", "kwh", "kwhLwbp", "kwhWbp", "kvarh", "biayaBeban", "biayaKwh", "biayaKvarh", "ttlb", "jumlah", "vaPerPel", "kwhPerPel", "rpPerKwh", "jamNyala", "kwhYtd", "kvarhYtd", "bebanYtd", "kwhBiayaYtd", "kvarhBiayaYtd", "ttlbYtd", "jumlahYtd", "rpPerKwhYtd") VALUES
  ('cmww38j34003mrdv7h6c85go3', 'cmww38j33002wrdv7kjktqsdb', 'I.1 / 900 VA I', 'I', 'detail', 25, 4, 3600, 218.7, 218.7, 0, 0, 0, 131065, 0, NULL, 131065, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j34003nrdv7rgk57s2z', 'cmww38j33002wrdv7kjktqsdb', 'I.1 / 1.300 VA', 'I', 'detail', 26, 22, 28600, 1769.78, 1769.78, 0, 0, 0, 1645612, 0, NULL, 1645612, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j34003ordv75bvwkrbu', 'cmww38j33002wrdv7kjktqsdb', 'I.1 / 2.200 VA', 'I', 'detail', 27, 20, 44000, 3068.9, 3068.9, 0, 0, 0, 2944754, 0, NULL, 2944754, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j34003prdv79nd1fefv', 'cmww38j33002wrdv7kjktqsdb', 'I.1 / 3.500 s.d 14 kVA', 'I', 'detail', 28, 127, 977500, 65491.91, 65491.91, 0, 0, 0, 72704363, 0, NULL, 72704363, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j34003qrdv7blhq1s4s', 'cmww38j33002wrdv7kjktqsdb', 'I.2 / > 14 kVA s.d 200 kVA', 'I', 'detail', 29, 620, 85959500, 12684619, 10880425, 1804194, 159347, 0, 13209733590, 168429779, NULL, 13378163369, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j34003rrdv7ywipm3hs', 'cmww38j33002wrdv7kjktqsdb', 'I.3 / > 200 kVA', 'I', 'detail', 30, 76, 93725000, 17233120, 14641775, 2591345, 33022, 0, 19208111867, 36810944, NULL, 19244922811, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j34003srdv7b0tmx0ab', 'cmww38j33002wrdv7kjktqsdb', 'I.4 / 30.000 kVA keatas', 'I', 'detail', 31, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j34003trdv79bd9mnma', 'cmww38j33002wrdv7kjktqsdb', 'JUMLAH I', 'I', 'subtotal', 32, 873, 180740000, 29988628.39, 25593089.39, 4395539, 192369, 35100, 32495396264, 205240723, NULL, 32700672087, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j34003urdv7om2k8f90', 'cmww38j33002wrdv7kjktqsdb', 'P.1 / 450 VA', 'P', 'detail', 33, 53, 23850, 2045.6, 2045.6, 0, 0, 270000, 1225975, 0, NULL, 1495975, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j34003vrdv70qaxv91v', 'cmww38j33002wrdv7kjktqsdb', 'P.1 / 900 VA', 'P', 'detail', 34, 273, 245700, 16752.37, 16752.37, 0, 0, 1815480, 11347600, 0, NULL, 13163080, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j34003wrdv7i0ry0km6', 'cmww38j33002wrdv7kjktqsdb', 'P.1 / 1.300 VA', 'P', 'detail', 35, 241, 313300, 27080.34, 27080.34, 0, 0, 0, 28068816, 0, NULL, 28068816, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j34003xrdv73q4ti5g3', 'cmww38j33002wrdv7kjktqsdb', 'P.1 / 2.200 VA s.d 5.500 VA', 'P', 'detail', 36, 750, 3052700, 332567.15, 332567.15, 0, 0, 0, 357780040, 0, NULL, 357780040, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j34003yrdv7mkqfi0tb', 'cmww38j33002wrdv7kjktqsdb', 'P.1 / 6.600 VA s.d 200 kVA I', 'P', 'detail', 37, 381, 9522800, 1164202.34, 1164202.34, 0, 0, 0, 1978480820, 0, NULL, 1978480820, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j34003zrdv7bjr8j06m', 'cmww38j33002wrdv7kjktqsdb', 'P.2 / > 200 kVA', 'P', 'detail', 38, 3, 825000, 88823, 71138, 17685, 0, 0, 138197659, 0, NULL, 138197659, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j340040rdv7hntnsdxk', 'cmww38j33002wrdv7kjktqsdb', 'P.3', 'P', 'detail', 39, 2382, 6915325, 1053787.66, 1053787.66, 0, 0, 0, 1790641907, 0, NULL, 1790641907, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j340041rdv7pi3uwplu', 'cmww38j33002wrdv7kjktqsdb', 'JUMLAH P', 'P', 'subtotal', 40, 4083, 20898675, 2685258.46, 2667573.46, 17685, 0, 2085480, 4305742817, 0, NULL, 4307828297, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j340042rdv7yuk2khax', 'cmww38j33002wrdv7kjktqsdb', 'T / TM > 200 kVA s.d <30.000 kVA', 'T', 'detail', 41, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j340043rdv7un34c5oi', 'cmww38j33002wrdv7kjktqsdb', 'T / TT 30.000 kVA keatas', 'T', 'detail', 42, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j340044rdv714kg52su', 'cmww38j33002wrdv7kjktqsdb', 'C / TR s.d 200 kVA', 'C', 'detail', 43, 12, 270700, 812, 706, 106, 0, 0, 1165840, 0, NULL, 1165840, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j340045rdv75efj0r4u', 'cmww38j33002wrdv7kjktqsdb', 'C / TM > 200 kVA s.d <30.000 kVA', 'C', 'detail', 44, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j340046rdv73zpif29i', 'cmww38j33002wrdv7kjktqsdb', 'C / TT 30.000 kVA keatas', 'C', 'detail', 45, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j340047rdv7n0r7d8aj', 'cmww38j33002wrdv7kjktqsdb', 'L / TR s.d 200 kVA', 'L', 'detail', 46, 129, 722800, 89573.782, 89573.782, 0, 0, 0, 171811256, 0, NULL, 171811256, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j340048rdv7dpenovgh', 'cmww38j33002wrdv7kjktqsdb', 'L / TM > 200 kVA s.d <30.000 kVA', 'L', 'detail', 47, 0, 0, 0, 0, 0, 480, 0, 0, 907776, NULL, 907776, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j340049rdv7xhs45iyw', 'cmww38j33002wrdv7kjktqsdb', 'L / TT 30.000 kVA keatas', 'L', 'detail', 48, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j34004ardv7g2vpb3tm', 'cmww38j33002wrdv7kjktqsdb', 'JUMLAH', NULL, 'total', 49, 687140, 1134609625, 123716476.782, 118829555.782, 4886921, 210947, 1304131035, 135641636515, 224655059, NULL, 137170422609, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL);
INSERT INTO "Bagian" (id, "laporanId", jenis, tipe, sumber) VALUES
  ('cmww38j35004brdv7palmbdwd', 'cmww38j2x0001rdv75cmf9aro', 'LPB', 'LAP2', 'upload');
INSERT INTO "Baris" ("id", "bagianId", "label", "kategori", "jenisBaris", "urutan", "pelanggan", "daya", "kwh", "kwhLwbp", "kwhWbp", "kvarh", "biayaBeban", "biayaKwh", "biayaKvarh", "ttlb", "jumlah", "vaPerPel", "kwhPerPel", "rpPerKwh", "jamNyala", "kwhYtd", "kvarhYtd", "bebanYtd", "kwhBiayaYtd", "kvarhBiayaYtd", "ttlbYtd", "jumlahYtd", "rpPerKwhYtd") VALUES
  ('cmww38j35004crdv7fdtmyrg3', 'cmww38j35004brdv7palmbdwd', 'S.1 / 450 VA I', 'S', 'detail', 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 450, 35.81, 325, 80, 412764.462, 0, 0, 135308619, 0, NULL, 135308619, 328),
  ('cmww38j35004drdv7h0ghbdb1', 'cmww38j35004brdv7palmbdwd', 'S.1 / 900 VA I', 'S', 'detail', 1, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 900, 70.52, 455, 78, 3076016.022, 0, 0, 1400128281, 0, NULL, 1400128281, 455),
  ('cmww38j35004erdv79hm0k2b6', 'cmww38j35004brdv7palmbdwd', 'S.1 / 1.300 VA', 'S', 'detail', 2, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 1300, 105.32, 706, 81, 1666925.482, 0, 0, 1179667703, 0, NULL, 1179667703, 708),
  ('cmww38j35004frdv706piclqn', 'cmww38j35004brdv7palmbdwd', 'S.1 / 2.200 VA', 'S', 'detail', 3, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 2200, 172.9, 760, 79, 1838997.93, 0, 0, 1396640205, 0, NULL, 1396640205, 759),
  ('cmww38j35004grdv7j0u9skd5', 'cmww38j35004brdv7palmbdwd', 'S.1 / 3.500 VA s.d 200 kVA', 'S', 'detail', 4, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 5194, 374.01, 899, 72, 4501218.342, 0, 0, 4047658972, 0, NULL, 4047658972, 899),
  ('cmww38j35004hrdv721kjp7os', 'cmww38j35004brdv7palmbdwd', 'S.2 / > 200 kVA s.d < 30.000 kVA', 'S', 'detail', 5, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, 0),
  ('cmww38j35004irdv7cmtkftcd', 'cmww38j35004brdv7palmbdwd', 'JUMLAH S', 'S', 'subtotal', 6, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 1668, 126.78, 719, 76, 11495922.238, 0, 0, 8159403780, 0, NULL, 8159403780, 710),
  ('cmww38j35004jrdv7skqio8j6', 'cmww38j35004brdv7palmbdwd', 'R.1 / 450 VA I', 'R', 'detail', 7, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 450, 61.97, 414, 138, 12704069.626, 0, 0, 5267986901, 0, NULL, 5267986901, 415),
  ('cmww38j35004krdv7zlk8g6yw', 'cmww38j35004brdv7palmbdwd', 'R.1 / 900 VA I', 'R', 'detail', 8, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 900, 99, 604, 110, 63766818.651, 0, 0, 38541262026, 0, NULL, 38541262026, 604),
  ('cmww38j35004lrdv7kbrn0ual', 'cmww38j35004brdv7palmbdwd', 'R.1M / 900 VA I', 'R', 'detail', 9, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 900, 79.6, 1349, 88, 134572500.153, 0, 0, 181642914731, 0, NULL, 181642914731, 1350),
  ('cmww38j35004mrdv7jb0ymhwt', 'cmww38j35004brdv7palmbdwd', 'R.1 / 1.300 VA', 'R', 'detail', 10, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 1300, 114.8, 1442, 88, 41663171.742, 0, 0, 60131704608, 0, NULL, 60131704608, 1443),
  ('cmww38j35004nrdv7dwb9a4wg', 'cmww38j35004brdv7palmbdwd', 'R.1 / 2.200 VA', 'R', 'detail', 11, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 2200, 179.61, 1443, 82, 29046249.648, 0, 0, 41925168290, 0, NULL, 41925168290, 1443),
  ('cmww38j35004ordv7v6enfkhb', 'cmww38j35004brdv7palmbdwd', 'R.2 / 3.500 VA s.d 5.500 VA', 'R', 'detail', 12, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 4612, 246.03, 1699, 53, 19684545.324, 0, 0, 33446561194, 0, NULL, 33446561194, 1699),
  ('cmww38j35004prdv7c502g9zo', 'cmww38j35004brdv7palmbdwd', 'R.3 / 6.600 VA s.d 200 kVA I', 'R', 'detail', 13, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 8556, 525.72, 1695, 61, 1588244.41, 0, 0, 2694483751, 0, NULL, 2694483751, 1697),
  ('cmww38j35004qrdv7f7jgr896', 'cmww38j35004brdv7palmbdwd', 'R.3 / > 200 kVA s.d < 30.000 kVA I', 'R', 'detail', 14, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, 0),
  ('cmww38j35004rrdv74fhjdvpk', 'cmww38j35004brdv7palmbdwd', 'JUMLAH R', 'R', 'subtotal', 15, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 1095, 96.85, 1205, 88, 303025599.554, 0, 0, 363650081501, 0, NULL, 363650081501, 1200),
  ('cmww38j35004srdv7pduf2fpo', 'cmww38j35004brdv7palmbdwd', 'B.1 / 450 VA I', 'B', 'detail', 16, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 450, 52.96, 534, 118, 1041739.31, 0, 0, 557153958, 0, NULL, 557153958, 535),
  ('cmww38j35004trdv7tmrcn7ak', 'cmww38j35004brdv7palmbdwd', 'B.1 / 900 VA I', 'B', 'detail', 17, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 900, 128.8, 629, 143, 10548871.781, 0, 0, 6644622320, 0, NULL, 6644622320, 630),
  ('cmww38j35004urdv7g0w8gv0h', 'cmww38j35004brdv7palmbdwd', 'B.1 / 1.300 VA', 'B', 'detail', 18, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 1300, 130.41, 963, 100, 20039390.321, 0, 0, 19355429488, 0, NULL, 19355429488, 966),
  ('cmww38j35004vrdv7wtxpsgw4', 'cmww38j35004brdv7palmbdwd', 'B.1 / 2.200 VA s.d 5.500 VA', 'B', 'detail', 19, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 4355, 206.43, 1099, 47, 94405992.218, 0, 0, 103782716529, 0, NULL, 103782716529, 1099),
  ('cmww38j35004wrdv7v15pjc7b', 'cmww38j35004brdv7palmbdwd', 'B.2 / 6.600 VA s.d 200 kVA I', 'B', 'detail', 20, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 11805, 691.18, 1438, 59, 9274048.189, 0, 0, 13390214102, 0, NULL, 13390214102, 1444),
  ('cmww38j35004xrdv77yho46nh', 'cmww38j35004brdv7palmbdwd', 'B.3 / > 200 kVA s.d <30.000 kVA', 'B', 'detail', 21, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, 0),
  ('cmww38j35004yrdv7wwtwdj39', 'cmww38j35004brdv7palmbdwd', 'B.3 / 30.000 kVA keatas', 'B', 'detail', 22, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, 0),
  ('cmww38j35004zrdv786xci7nc', 'cmww38j35004brdv7palmbdwd', 'JUMLAH B', 'B', 'subtotal', 23, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 3298, 186.61, 1063, 57, 135310041.819, 0, 0, 143730136397, 0, NULL, 143730136397, 1062),
  ('cmww38j350050rdv7a4gq8ul1', 'cmww38j35004brdv7palmbdwd', 'I.1 / 450 VA I', 'I', 'detail', 24, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 450, 100.1, 485, 222, 340.34, 0, 0, 165046, 0, NULL, 165046, 485);
INSERT INTO "Baris" ("id", "bagianId", "label", "kategori", "jenisBaris", "urutan", "pelanggan", "daya", "kwh", "kwhLwbp", "kwhWbp", "kvarh", "biayaBeban", "biayaKwh", "biayaKvarh", "ttlb", "jumlah", "vaPerPel", "kwhPerPel", "rpPerKwh", "jamNyala", "kwhYtd", "kvarhYtd", "bebanYtd", "kwhBiayaYtd", "kvarhBiayaYtd", "ttlbYtd", "jumlahYtd", "rpPerKwhYtd") VALUES
  ('cmww38j360051rdv71ae56g9j', 'cmww38j35004brdv7palmbdwd', 'I.1 / 900 VA I', 'I', 'detail', 25, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 900, 54.68, 599, 61, 3080.99, 0, 0, 1846766, 0, NULL, 1846766, 599),
  ('cmww38j360052rdv7nbb8d2lc', 'cmww38j35004brdv7palmbdwd', 'I.1 / 1.300 VA', 'I', 'detail', 26, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 1300, 80.44, 930, 62, 20893.34, 0, 0, 19428248, 0, NULL, 19428248, 930),
  ('cmww38j360053rdv7w7e9gl10', 'cmww38j35004brdv7palmbdwd', 'I.1 / 2.200 VA', 'I', 'detail', 27, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 2200, 151.22, 959, 69, 27486.04, 0, 0, 26371626, 0, NULL, 26371626, 959),
  ('cmww38j360054rdv7me53rh4h', 'cmww38j35004brdv7palmbdwd', 'I.1 / 3.500 s.d 14 kVA', 'I', 'detail', 28, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 7249, 457.47, 1109, 63, 348225.18, 0, 0, 387016582, 0, NULL, 387016582, 1111),
  ('cmww38j360055rdv7w3khnlh3', 'cmww38j35004brdv7palmbdwd', 'I.2 / > 14 kVA s.d 200 kVA', 'I', 'detail', 29, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, 0),
  ('cmww38j360056rdv7z289uyi0', 'cmww38j35004brdv7palmbdwd', 'I.3 / > 200 kVA', 'I', 'detail', 30, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, 0),
  ('cmww38j360057rdv7lgratefs', 'cmww38j35004brdv7palmbdwd', 'I.4 / 30.000 kVA keatas', 'I', 'detail', 31, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, 0),
  ('cmww38j360058rdv7jfnl72ql', 'cmww38j35004brdv7palmbdwd', 'JUMLAH I', 'I', 'subtotal', 32, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 5556, 352.3, 1092, 63, 400025.89, 0, 0, 434828268, 0, NULL, 434828268, 1087),
  ('cmww38j360059rdv7nxy5hbfj', 'cmww38j35004brdv7palmbdwd', 'P.1 / 450 VA', 'P', 'detail', 33, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 450, 19.68, 685, 44, 4228.4, 0, 0, 2896289, 0, NULL, 2896289, 685),
  ('cmww38j36005ardv7ehlvupdo', 'cmww38j35004brdv7palmbdwd', 'P.1 / 900 VA', 'P', 'detail', 34, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 900, 44.14, 754, 49, 76827.08, 0, 0, 58425930, 0, NULL, 58425930, 760),
  ('cmww38j36005brdv7gha7dfad', 'cmww38j35004brdv7palmbdwd', 'P.1 / 1.300 VA', 'P', 'detail', 35, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 1300, 83.85, 1023, 64, 113982.19, 0, 0, 119634551, 0, NULL, 119634551, 1050),
  ('cmww38j36005crdv7baa6v8cm', 'cmww38j35004brdv7palmbdwd', 'P.1 / 2.200 VA s.d 5.500 VA', 'P', 'detail', 36, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 4276, 339.57, 1076, 79, 1091820.092, 0, 0, 1174402669, 0, NULL, 1174402669, 1076),
  ('cmww38j36005drdv7yg0h1jss', 'cmww38j35004brdv7palmbdwd', 'P.1 / 6.600 VA s.d 200 kVA I', 'P', 'detail', 37, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 14016, 1397.4, 1699, 100, 1009682.818, 0, 0, 1715607866, 0, NULL, 1715607866, 1699),
  ('cmww38j36005erdv7rxq88xnv', 'cmww38j35004brdv7palmbdwd', 'P.2 / > 200 kVA', 'P', 'detail', 38, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, 0),
  ('cmww38j36005frdv7onnk179d', 'cmww38j35004brdv7palmbdwd', 'P.3', 'P', 'detail', 39, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 1684, 84.8, 1693, 50, 358369.721, 0, 0, 608719446, 0, NULL, 608719446, 1699),
  ('cmww38j36005grdv7fa59i96k', 'cmww38j35004brdv7palmbdwd', 'JUMLAH P', 'P', 'subtotal', 40, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 3291, 260.62, 1408, 79, 2654910.301, 0, 0, 3679686751, 0, NULL, 3679686751, 1386),
  ('cmww38j36005hrdv7ag0aeuof', 'cmww38j35004brdv7palmbdwd', 'T / TM > 200 kVA s.d <30.000 kVA', 'T', 'detail', 41, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, 0),
  ('cmww38j36005irdv7c1jz8nlf', 'cmww38j35004brdv7palmbdwd', 'T / TT 30.000 kVA keatas', 'T', 'detail', 42, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, 0),
  ('cmww38j36005jrdv7zyksat5h', 'cmww38j35004brdv7palmbdwd', 'C / TR s.d 200 kVA', 'C', 'detail', 43, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, 0),
  ('cmww38j36005krdv7mbe1ilix', 'cmww38j35004brdv7palmbdwd', 'C / TM > 200 kVA s.d <30.000 kVA', 'C', 'detail', 44, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, 0),
  ('cmww38j36005lrdv7ayb0lpc4', 'cmww38j35004brdv7palmbdwd', 'C / TT 30.000 kVA keatas', 'C', 'detail', 45, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, 0),
  ('cmww38j36005mrdv7lzucdzcw', 'cmww38j35004brdv7palmbdwd', 'L / TR s.d 200 kVA', 'L', 'detail', 46, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 5467, 200.95, 1557, 37, 209698.44, 0, 0, 413783142, 0, NULL, 413783142, 1973),
  ('cmww38j36005nrdv7wlqhest4', 'cmww38j35004brdv7palmbdwd', 'L / TM > 200 kVA s.d <30.000 kVA', 'L', 'detail', 47, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, 0),
  ('cmww38j36005ordv7kzuak31g', 'cmww38j35004brdv7palmbdwd', 'L / TT 30.000 kVA keatas', 'L', 'detail', 48, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, 0),
  ('cmww38j36005prdv712ekmu8j', 'cmww38j35004brdv7palmbdwd', 'JUMLAH', NULL, 'total', 49, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 1501, 113.82, 1153, 76, 453096198.242, 0, 0, 520067919839, 0, NULL, 520067919839, 1148);
INSERT INTO "Bagian" (id, "laporanId", jenis, tipe, sumber) VALUES
  ('cmww38j36005qrdv7ptbgomtx', 'cmww38j2x0001rdv75cmf9aro', 'PASCA', 'LAP2', 'upload');
INSERT INTO "Baris" ("id", "bagianId", "label", "kategori", "jenisBaris", "urutan", "pelanggan", "daya", "kwh", "kwhLwbp", "kwhWbp", "kvarh", "biayaBeban", "biayaKwh", "biayaKvarh", "ttlb", "jumlah", "vaPerPel", "kwhPerPel", "rpPerKwh", "jamNyala", "kwhYtd", "kvarhYtd", "bebanYtd", "kwhBiayaYtd", "kvarhBiayaYtd", "ttlbYtd", "jumlahYtd", "rpPerKwhYtd") VALUES
  ('cmww38j36005rrdv7c30m4ivv', 'cmww38j36005qrdv7ptbgomtx', 'S.1 / 450 VA I', 'S', 'detail', 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 450, 183.44, 331, 408, 2001063, 0, 107014950, 429293868, 0, NULL, 634065158, 317),
  ('cmww38j36005srdv7vhecr7g5', 'cmww38j36005qrdv7ptbgomtx', 'S.1 / 900 VA I', 'S', 'detail', 1, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 900, 215.51, 378, 239, 5447335, 0, 506260500, 843151047, 0, NULL, 1927538023, 354),
  ('cmww38j36005trdv7ozqkc5vm', 'cmww38j36005qrdv7ptbgomtx', 'S.1 / 1.300 VA', 'S', 'detail', 2, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 1300, 169.46, 719, 130, 1535106, 0, 3850536, 1096458242, 0, NULL, 1100308778, 717),
  ('cmww38j37005urdv7joyzcwqo', 'cmww38j36005qrdv7ptbgomtx', 'S.1 / 2.200 VA', 'S', 'detail', 3, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 2200, 251.79, 760, 114, 2298523, 0, 2958960, 1758639556, 0, NULL, 1761598516, 766),
  ('cmww38j37005vrdv7tchflzhl', 'cmww38j36005qrdv7ptbgomtx', 'S.1 / 3.500 VA s.d 200 kVA', 'S', 'detail', 4, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 12058, 1559.09, 900, 129, 17340645, 0, 2394450, 15600766981, 0, NULL, 15603161431, 900),
  ('cmww38j37005wrdv7t77ioxsf', 'cmww38j36005qrdv7ptbgomtx', 'S.2 / > 200 kVA s.d < 30.000 kVA', 'S', 'detail', 5, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 677222, 103520.67, 892, 153, 7906242, 33089, 0, 7026675004, 30607325, NULL, 7057282329, 893),
  ('cmww38j37005xrdv7mlxlzzri', 'cmww38j36005qrdv7ptbgomtx', 'JUMLAH S', 'S', 'subtotal', 6, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 3909, 580.7, 779, 149, 36528914, 33089, 622479396, 27430867514, 30607325, NULL, 28083954235, 769),
  ('cmww38j37005yrdv7lpuqacm8', 'cmww38j36005qrdv7ptbgomtx', 'R.1 / 450 VA I', 'R', 'detail', 7, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 450, 82.91, 409, 184, 81026988, 0, 4967475975, 5101591142, 0, NULL, 32992148702, 407),
  ('cmww38j37005zrdv7a7q4c5eo', 'cmww38j36005qrdv7ptbgomtx', 'R.1 / 900 VA I', 'R', 'detail', 8, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 900, 125.31, 592, 139, 42315611, 0, 6294289020, 2012702836, 0, NULL, 25193546034, 595),
  ('cmww38j370060rdv7oh4lmtwm', 'cmww38j36005qrdv7ptbgomtx', 'R.1M / 900 VA I', 'R', 'detail', 9, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 900, 115.4, 1353, 128, 100532157, 0, 2240163, 136097673337, 0, NULL, 136099913500, 1354),
  ('cmww38j370061rdv7m1bvyy4y', 'cmww38j36005qrdv7ptbgomtx', 'R.1 / 1.300 VA', 'R', 'detail', 10, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 1300, 181.08, 1445, 139, 16120957, 0, 2686431, 23298106582, 0, NULL, 23300793013, 1445),
  ('cmww38j370062rdv70m0k221n', 'cmww38j36005qrdv7ptbgomtx', 'R.1 / 2.200 VA', 'R', 'detail', 11, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 2200, 279.12, 1445, 127, 12100303, 0, 147540, 17495292606, 0, NULL, 17495440146, 1446),
  ('cmww38j370063rdv7cw1uans7', 'cmww38j36005qrdv7ptbgomtx', 'R.2 / 3.500 VA s.d 5.500 VA', 'R', 'detail', 12, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 4375, 536.66, 1699, 123, 6823890, 0, 13530, 11597360833, 0, NULL, 11597374363, 1700),
  ('cmww38j370064rdv7guhvr1ye', 'cmww38j36005qrdv7ptbgomtx', 'R.3 / 6.600 VA s.d 200 kVA I', 'R', 'detail', 13, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 15009, 1715.49, 1700, 114, 3987307, 0, 6105, 6776353678, 0, NULL, 6776359783, 1699),
  ('cmww38j370065rdv7wvv3fhm2', 'cmww38j36005qrdv7ptbgomtx', 'R.3 / > 200 kVA s.d < 30.000 kVA I', 'R', 'detail', 14, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, 0),
  ('cmww38j370066rdv7q183ajv6', 'cmww38j36005qrdv7ptbgomtx', 'JUMLAH R', 'R', 'subtotal', 15, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 789, 113.27, 968, 144, 262907213, 0, 11266858764, 242188716777, 0, NULL, 253455575541, 964),
  ('cmww38j370067rdv7z2uaukc4', 'cmww38j36005qrdv7ptbgomtx', 'B.1 / 450 VA I', 'B', 'detail', 16, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 450, 80.68, 497, 179, 6148907, 0, 839278884, 594628707, 0, NULL, 3086059911, 502),
  ('cmww38j370068rdv7gevcao6x', 'cmww38j36005qrdv7ptbgomtx', 'B.1 / 900 VA I', 'B', 'detail', 17, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 900, 141.91, 606, 158, 1859367, 0, 309680473, 507288468, 0, NULL, 1107278914, 596),
  ('cmww38j370069rdv72dgh9c24', 'cmww38j36005qrdv7ptbgomtx', 'B.1 / 1.300 VA', 'B', 'detail', 18, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 1300, 198.45, 969, 153, 1733883, 0, 2810220, 1678170572, 0, NULL, 1680980792, 969),
  ('cmww38j37006ardv7w0t4047n', 'cmww38j36005qrdv7ptbgomtx', 'B.1 / 2.200 VA s.d 5.500 VA', 'B', 'detail', 19, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 3415, 478.71, 1100, 140, 6314281, 0, 217321, 6947342278, 0, NULL, 6947559599, 1100),
  ('cmww38j37006brdv7t1hgpx0z', 'cmww38j36005qrdv7ptbgomtx', 'B.2 / 6.600 VA s.d 200 kVA I', 'B', 'detail', 20, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 23502, 3174.3, 1445, 135, 75368105, 0, 0, 108879283316, 0, NULL, 108879283316, 1445),
  ('cmww38j37006crdv73545vfzz', 'cmww38j36005qrdv7ptbgomtx', 'B.3 / > 200 kVA s.d <30.000 kVA', 'B', 'detail', 21, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 651667, 91489.14, 1131, 140, 16827306, 89118, 0, 18967514713, 99343400, NULL, 19066858113, 1133),
  ('cmww38j37006drdv71hliopyc', 'cmww38j36005qrdv7ptbgomtx', 'B.3 / 30.000 kVA keatas', 'B', 'detail', 22, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, 0),
  ('cmww38j37006erdv7kny1lu7w', 'cmww38j36005qrdv7ptbgomtx', 'JUMLAH B', 'B', 'subtotal', 23, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 6130, 849.32, 1305, 139, 108251849, 89118, 1151986898, 139516690347, 99343400, NULL, 140768020645, 1300),
  ('cmww38j37006frdv7yu67xgf4', 'cmww38j36005qrdv7ptbgomtx', 'I.1 / 450 VA I', 'I', 'detail', 24, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 450, 80, 465, 178, 2112, 0, 351000, 118720, 0, NULL, 1010870, 479);
INSERT INTO "Baris" ("id", "bagianId", "label", "kategori", "jenisBaris", "urutan", "pelanggan", "daya", "kwh", "kwhLwbp", "kwhWbp", "kvarh", "biayaBeban", "biayaKwh", "biayaKvarh", "ttlb", "jumlah", "vaPerPel", "kwhPerPel", "rpPerKwh", "jamNyala", "kwhYtd", "kvarhYtd", "bebanYtd", "kwhBiayaYtd", "kvarhBiayaYtd", "ttlbYtd", "jumlahYtd", "rpPerKwhYtd") VALUES
  ('cmww38j37006grdv7ld9hsfbf', 'cmww38j36005qrdv7ptbgomtx', 'I.1 / 900 VA I', 'I', 'detail', 25, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, 0),
  ('cmww38j37006hrdv7w4kojzyf', 'cmww38j36005qrdv7ptbgomtx', 'I.1 / 1.300 VA', 'I', 'detail', 26, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, 0),
  ('cmww38j37006irdv7q6urksjf', 'cmww38j36005qrdv7ptbgomtx', 'I.1 / 2.200 VA', 'I', 'detail', 27, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 2200, 173.5, 960, 79, 2194, 0, 0, 2106240, 0, NULL, 2106240, 960),
  ('cmww38j37006jrdv7mkbznaxd', 'cmww38j36005qrdv7ptbgomtx', 'I.1 / 3.500 s.d 14 kVA', 'I', 'detail', 28, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 9836, 793.55, 1112, 81, 137643, 0, 0, 152271008, 1237747, NULL, 153508755, 1115),
  ('cmww38j37006krdv7hbrvfml3', 'cmww38j36005qrdv7ptbgomtx', 'I.2 / > 14 kVA s.d 200 kVA', 'I', 'detail', 29, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 138644, 20459.06, 1055, 148, 106661866, 2034766, 0, 110539108477, 2150747662, NULL, 112689856139, 1057),
  ('cmww38j37006lrdv71a3el689', 'cmww38j36005qrdv7ptbgomtx', 'I.3 / > 200 kVA', 'I', 'detail', 30, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 1233224, 226751.58, 1117, 184, 161216898, 612974, 0, 179843884693, 683291166, NULL, 180527175859, 1120),
  ('cmww38j37006mrdv73dmxl76c', 'cmww38j36005qrdv7ptbgomtx', 'I.4 / 30.000 kVA keatas', 'I', 'detail', 31, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, 0),
  ('cmww38j37006nrdv7or3nprbe', 'cmww38j36005qrdv7ptbgomtx', 'JUMLAH I', 'I', 'subtotal', 32, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 248834, 41404.96, 1090, 166, 268020713, 2647740, 351000, 290538030288, 2835276575, NULL, 293373657863, 1095),
  ('cmww38j37006ordv77sqcic35', 'cmww38j36005qrdv7ptbgomtx', 'P.1 / 450 VA', 'P', 'detail', 33, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 450, 53.1, 744, 118, 12514, 0, 2349000, 7195550, 0, NULL, 9544550, 763),
  ('cmww38j37006prdv70n1vbkgu', 'cmww38j36005qrdv7ptbgomtx', 'P.1 / 900 VA', 'P', 'detail', 34, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 900, 101.48, 818, 113, 76601, 0, 18009996, 45975476, 0, NULL, 63985472, 835),
  ('cmww38j37006qrdv7ppitp6kd', 'cmww38j36005qrdv7ptbgomtx', 'P.1 / 1.300 VA', 'P', 'detail', 35, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 1300, 164.71, 1049, 127, 139895, 0, 8118, 146644789, 0, NULL, 146652907, 1048),
  ('cmww38j37006rrdv7p81348sb', 'cmww38j36005qrdv7ptbgomtx', 'P.1 / 2.200 VA s.d 5.500 VA', 'P', 'detail', 36, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 3792, 583.74, 1076, 154, 1683447, 0, 16236, 1811306457, 0, NULL, 1811322693, 1076),
  ('cmww38j37006srdv7mw1zs444', 'cmww38j36005qrdv7ptbgomtx', 'P.1 / 6.600 VA s.d 200 kVA I', 'P', 'detail', 37, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 29800, 3781.52, 1700, 127, 8902783, 0, 0, 15129448791, 0, NULL, 15129448791, 1699),
  ('cmww38j37006trdv7adonjys8', 'cmww38j36005qrdv7ptbgomtx', 'P.2 / > 200 kVA', 'P', 'detail', 38, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 275000, 29607.67, 1556, 108, 710080, 0, 0, 1089539306, 0, NULL, 1089539306, 1534),
  ('cmww38j37006urdv7lm8feqyw', 'cmww38j36005qrdv7ptbgomtx', 'P.3', 'P', 'detail', 39, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 3244, 542.26, 1700, 167, 10153511, 0, 1060507, 17256197882, 0, NULL, 17257258389, 1700),
  ('cmww38j37006vrdv71di2ixh2', 'cmww38j36005qrdv7ptbgomtx', 'JUMLAH P', 'P', 'subtotal', 40, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 6111, 873.3, 1636, 143, 21678831, 0, 21443857, 35486308251, 0, NULL, 35507752108, 1638),
  ('cmww38j37006wrdv7ombnkibk', 'cmww38j36005qrdv7ptbgomtx', 'T / TM > 200 kVA s.d <30.000 kVA', 'T', 'detail', 41, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, 0),
  ('cmww38j37006xrdv7bzyqc2fm', 'cmww38j36005qrdv7ptbgomtx', 'T / TT 30.000 kVA keatas', 'T', 'detail', 42, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, 0),
  ('cmww38j37006yrdv72zyw2b4g', 'cmww38j36005qrdv7ptbgomtx', 'C / TR s.d 200 kVA', 'C', 'detail', 43, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 22558, 67.67, 1436, 3, 5010, 0, 0, 7213350, 0, NULL, 7213350, 1440),
  ('cmww38j37006zrdv7624hbjft', 'cmww38j36005qrdv7ptbgomtx', 'C / TM > 200 kVA s.d <30.000 kVA', 'C', 'detail', 44, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, 0),
  ('cmww38j370070rdv7jqpto32k', 'cmww38j36005qrdv7ptbgomtx', 'C / TT 30.000 kVA keatas', 'C', 'detail', 45, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, 0),
  ('cmww38j370071rdv7lxa980g7', 'cmww38j36005qrdv7ptbgomtx', 'L / TR s.d 200 kVA', 'L', 'detail', 46, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 23000, 63851.78, 2064, 2776, 885122.448, 0, 0, 1785791569, 0, NULL, 1785791569, 2018),
  ('cmww38j370072rdv79u1q8iwf', 'cmww38j36005qrdv7ptbgomtx', 'L / TM > 200 kVA s.d <30.000 kVA', 'L', 'detail', 47, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 907776, 0, 692, 1162, 0, 1308710, 2197574, NULL, 3506284, 5067),
  ('cmww38j370073rdv74fjf4h0r', 'cmww38j36005qrdv7ptbgomtx', 'L / TT 30.000 kVA keatas', 'L', 'detail', 48, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, 0),
  ('cmww38j370074rdv7blal09kq', 'cmww38j36005qrdv7ptbgomtx', 'JUMLAH', NULL, 'total', 49, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 1891, 285.92, 1080, 151, 698278344.448, 2771109, 13063119915, 736954926806, 2967424874, NULL, 752985471595, 1078);
INSERT INTO "Bagian" (id, "laporanId", jenis, tipe, sumber) VALUES
  ('cmww38j380075rdv7bjh1uhrx', 'cmww38j2x0001rdv75cmf9aro', 'TOTAL', 'LAP2', 'upload');
INSERT INTO "Baris" ("id", "bagianId", "label", "kategori", "jenisBaris", "urutan", "pelanggan", "daya", "kwh", "kwhLwbp", "kwhWbp", "kvarh", "biayaBeban", "biayaKwh", "biayaKvarh", "ttlb", "jumlah", "vaPerPel", "kwhPerPel", "rpPerKwh", "jamNyala", "kwhYtd", "kvarhYtd", "bebanYtd", "kwhBiayaYtd", "kvarhBiayaYtd", "ttlbYtd", "jumlahYtd", "rpPerKwhYtd") VALUES
  ('cmww38j380076rdv7w19078ao', 'cmww38j380075rdv7bjh1uhrx', 'S.1 / 450 VA I', 'S', 'detail', 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 450, 115.02, 330, 256, 2413827.462, 0, 107014950, 564602487, 0, NULL, 769373777, 319),
  ('cmww38j380077rdv7hube2osa', 'cmww38j380075rdv7bjh1uhrx', 'S.1 / 900 VA I', 'S', 'detail', 1, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 900, 124.09, 406, 138, 8523351.022, 0, 506260500, 2243279328, 0, NULL, 3327666304, 390),
  ('cmww38j380078rdv7nytf6xxc', 'cmww38j380075rdv7bjh1uhrx', 'S.1 / 1.300 VA', 'S', 'detail', 2, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 1300, 128.88, 712, 99, 3202031.482, 0, 3850536, 2276125945, 0, NULL, 2279976481, 712),
  ('cmww38j380079rdv703x407k1', 'cmww38j380075rdv7bjh1uhrx', 'S.1 / 2.200 VA', 'S', 'detail', 3, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 2200, 208.72, 760, 95, 4137520.93, 0, 2958960, 3155279761, 0, NULL, 3158238721, 763),
  ('cmww38j38007ardv763mapr8h', 'cmww38j380075rdv7bjh1uhrx', 'S.1 / 3.500 VA s.d 200 kVA', 'S', 'detail', 4, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 8544, 952.45, 900, 111, 21841863.342, 0, 2394450, 19648425953, 0, NULL, 19650820403, 900),
  ('cmww38j38007brdv75c5zeqkz', 'cmww38j380075rdv7bjh1uhrx', 'S.2 / > 200 kVA s.d < 30.000 kVA', 'S', 'detail', 5, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 677222, 103520.67, 892, 153, 7906242, 33089, 0, 7026675004, 30607325, NULL, 7057282329, 893),
  ('cmww38j38007crdv7ep4afocn', 'cmww38j380075rdv7bjh1uhrx', 'JUMLAH S', 'S', 'subtotal', 6, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 2618, 319.22, 765, 122, 48024836.238, 33089, 622479396, 35590271294, 30607325, NULL, 36243358015, 755),
  ('cmww38j38007drdv7grnoymd6', 'cmww38j380075rdv7bjh1uhrx', 'R.1 / 450 VA I', 'R', 'detail', 7, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 450, 79.23, 410, 176, 93731057.626, 0, 4967475975, 10369578043, 0, NULL, 38260135603, 408),
  ('cmww38j38007erdv795zb2etg', 'cmww38j380075rdv7bjh1uhrx', 'R.1 / 900 VA I', 'R', 'detail', 8, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 900, 107.89, 599, 120, 106082429.651, 0, 6294289020, 40553964862, 0, NULL, 63734808060, 601),
  ('cmww38j38007frdv73hs0sehr', 'cmww38j380075rdv7bjh1uhrx', 'R.1M / 900 VA I', 'R', 'detail', 9, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 900, 91.47, 1351, 102, 235104657.153, 0, 2240163, 317740588068, 0, NULL, 317742828231, 1351),
  ('cmww38j38007grdv75kzqn7wm', 'cmww38j380075rdv7bjh1uhrx', 'R.1 / 1.300 VA', 'R', 'detail', 10, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 1300, 127.31, 1443, 98, 57784128.742, 0, 2686431, 83429811190, 0, NULL, 83432497621, 1444),
  ('cmww38j38007hrdv79gkhymdu', 'cmww38j380075rdv7bjh1uhrx', 'R.1 / 2.200 VA', 'R', 'detail', 11, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 2200, 199.78, 1444, 91, 41146552.648, 0, 147540, 59420460896, 0, NULL, 59420608436, 1444),
  ('cmww38j38007irdv7pqezktp6', 'cmww38j380075rdv7bjh1uhrx', 'R.2 / 3.500 VA s.d 5.500 VA', 'R', 'detail', 12, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 4581, 284.48, 1699, 62, 26508435.324, 0, 13530, 45043922027, 0, NULL, 45043935557, 1699),
  ('cmww38j38007jrdv73rcjxwnz', 'cmww38j380075rdv7bjh1uhrx', 'R.3 / 6.600 VA s.d 200 kVA I', 'R', 'detail', 13, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 11296, 1030.91, 1698, 91, 5575551.41, 0, 6105, 9470837429, 0, NULL, 9470843534, 1699),
  ('cmww38j38007krdv7tqm6zmc7', 'cmww38j380075rdv7bjh1uhrx', 'R.3 / > 200 kVA s.d < 30.000 kVA I', 'R', 'detail', 14, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, 0),
  ('cmww38j38007lrdv7a1n14p33', 'cmww38j380075rdv7bjh1uhrx', 'JUMLAH R', 'R', 'subtotal', 15, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 968, 103.67, 1097, 107, 565932812.554, 0, 11266858764, 605838798278, 0, NULL, 617105657042, 1090),
  ('cmww38j38007mrdv7dsxkke1e', 'cmww38j380075rdv7bjh1uhrx', 'B.1 / 450 VA I', 'B', 'detail', 16, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 450, 74.96, 503, 167, 7190646.31, 0, 839278884, 1151782665, 0, NULL, 3643213869, 507),
  ('cmww38j38007nrdv7s8m046vy', 'cmww38j380075rdv7bjh1uhrx', 'B.1 / 900 VA I', 'B', 'detail', 17, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 900, 130.42, 626, 145, 12408238.781, 0, 309680473, 7151910788, 0, NULL, 7751901234, 625),
  ('cmww38j38007ordv742tx0n1l', 'cmww38j380075rdv7bjh1uhrx', 'B.1 / 1.300 VA', 'B', 'detail', 18, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 1300, 133.82, 964, 103, 21773273.321, 0, 2810220, 21033600060, 0, NULL, 21036410280, 966),
  ('cmww38j38007prdv7vs4kavju', 'cmww38j380075rdv7bjh1uhrx', 'B.1 / 2.200 VA s.d 5.500 VA', 'B', 'detail', 19, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 4326, 214.84, 1099, 50, 100720273.218, 0, 217321, 110730058807, 0, NULL, 110730276128, 1099),
  ('cmww38j38007qrdv7xa8zaest', 'cmww38j380075rdv7bjh1uhrx', 'B.2 / 6.600 VA s.d 200 kVA I', 'B', 'detail', 20, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 18851, 2186.87, 1444, 116, 84642153.189, 0, 0, 122269497418, 0, NULL, 122269497418, 1445),
  ('cmww38j38007rrdv78usx61t7', 'cmww38j380075rdv7bjh1uhrx', 'B.3 / > 200 kVA s.d <30.000 kVA', 'B', 'detail', 21, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 651667, 91489.14, 1131, 140, 16827306, 89118, 0, 18967514713, 99343400, NULL, 19066858113, 1133),
  ('cmww38j38007srdv79mcbkl5y', 'cmww38j380075rdv7bjh1uhrx', 'B.3 / 30.000 kVA keatas', 'B', 'detail', 22, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, 0),
  ('cmww38j38007trdv73cq7qz7t', 'cmww38j380075rdv7bjh1uhrx', 'JUMLAH B', 'B', 'subtotal', 23, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 3751, 292.79, 1176, 78, 243561890.819, 89118, 1151986898, 283246826744, 99343400, NULL, 284498157042, 1168),
  ('cmww38j38007urdv751ycgdvl', 'cmww38j380075rdv7bjh1uhrx', 'I.1 / 450 VA I', 'I', 'detail', 24, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 450, 85.03, 471, 189, 2452.34, 0, 351000, 283766, 0, NULL, 1175916, 480);
INSERT INTO "Baris" ("id", "bagianId", "label", "kategori", "jenisBaris", "urutan", "pelanggan", "daya", "kwh", "kwhLwbp", "kwhWbp", "kvarh", "biayaBeban", "biayaKwh", "biayaKvarh", "ttlb", "jumlah", "vaPerPel", "kwhPerPel", "rpPerKwh", "jamNyala", "kwhYtd", "kvarhYtd", "bebanYtd", "kwhBiayaYtd", "kvarhBiayaYtd", "ttlbYtd", "jumlahYtd", "rpPerKwhYtd") VALUES
  ('cmww38j38007vrdv7hnd0la5b', 'cmww38j380075rdv7bjh1uhrx', 'I.1 / 900 VA I', 'I', 'detail', 25, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 900, 54.68, 599, 61, 3080.99, 0, 0, 1846766, 0, NULL, 1846766, 599),
  ('cmww38j38007wrdv7k3qj31kg', 'cmww38j380075rdv7bjh1uhrx', 'I.1 / 1.300 VA', 'I', 'detail', 26, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 1300, 80.44, 930, 62, 20893.34, 0, 0, 19428248, 0, NULL, 19428248, 930),
  ('cmww38j38007xrdv7sdi8sgf4', 'cmww38j380075rdv7bjh1uhrx', 'I.1 / 2.200 VA', 'I', 'detail', 27, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 2200, 153.45, 960, 70, 29680.04, 0, 0, 28477866, 0, NULL, 28477866, 959),
  ('cmww38j38007yrdv7ur6ndmf8', 'cmww38j380075rdv7bjh1uhrx', 'I.1 / 3.500 s.d 14 kVA', 'I', 'detail', 28, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 7697, 515.68, 1110, 67, 485868.18, 0, 0, 539287590, 1237747, NULL, 540525337, 1112),
  ('cmww38j38007zrdv7cep6a80r', 'cmww38j380075rdv7bjh1uhrx', 'I.2 / > 14 kVA s.d 200 kVA', 'I', 'detail', 29, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 138644, 20459.06, 1055, 148, 106661866, 2034766, 0, 110539108477, 2150747662, NULL, 112689856139, 1057),
  ('cmww38j380080rdv7jt3s480g', 'cmww38j380075rdv7bjh1uhrx', 'I.3 / > 200 kVA', 'I', 'detail', 30, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 1233224, 226751.58, 1117, 184, 161216898, 612974, 0, 179843884693, 683291166, NULL, 180527175859, 1120),
  ('cmww38j380081rdv7386ojfqy', 'cmww38j380075rdv7bjh1uhrx', 'I.4 / 30.000 kVA keatas', 'I', 'detail', 31, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, 0),
  ('cmww38j380082rdv77z8odxhz', 'cmww38j380075rdv7bjh1uhrx', 'JUMLAH I', 'I', 'subtotal', 32, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 207033, 34351.24, 1090, 166, 268420738.89, 2647740, 351000, 290972858556, 2835276575, NULL, 293808486131, 1095),
  ('cmww38j380083rdv72ka6thng', 'cmww38j380075rdv7bjh1uhrx', 'P.1 / 450 VA', 'P', 'detail', 33, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 450, 38.6, 731, 86, 16742.4, 0, 2349000, 10091839, 0, NULL, 12440839, 743),
  ('cmww38j380084rdv7auc3s2o8', 'cmww38j380075rdv7bjh1uhrx', 'P.1 / 900 VA', 'P', 'detail', 34, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 900, 61.36, 786, 68, 153428.08, 0, 18009996, 104401406, 0, NULL, 122411402, 798),
  ('cmww38j380085rdv7nk1emy10', 'cmww38j380075rdv7bjh1uhrx', 'P.1 / 1.300 VA', 'P', 'detail', 35, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 1300, 112.37, 1036, 86, 253877.19, 0, 8118, 266279340, 0, NULL, 266287458, 1049),
  ('cmww38j390086rdv7jerons19', 'cmww38j380075rdv7bjh1uhrx', 'P.1 / 2.200 VA s.d 5.500 VA', 'P', 'detail', 36, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 4070, 443.42, 1076, 109, 2775267.092, 0, 16236, 2985709126, 0, NULL, 2985725362, 1076),
  ('cmww38j390087rdv748lgn374', 'cmww38j380075rdv7bjh1uhrx', 'P.1 / 6.600 VA s.d 200 kVA I', 'P', 'detail', 37, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 24994, 3055.65, 1699, 122, 9912465.818, 0, 0, 16845056657, 0, NULL, 16845056657, 1699),
  ('cmww38j390088rdv7okuw1jwb', 'cmww38j380075rdv7bjh1uhrx', 'P.2 / > 200 kVA', 'P', 'detail', 38, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 275000, 29607.67, 1556, 108, 710080, 0, 0, 1089539306, 0, NULL, 1089539306, 1534),
  ('cmww38j390089rdv7zvkzr8ul', 'cmww38j380075rdv7bjh1uhrx', 'P.3', 'P', 'detail', 39, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 2903, 442.4, 1699, 152, 10511880.721, 0, 1060507, 17864917328, 0, NULL, 17865977835, 1700),
  ('cmww38j39008ardv7cc5pkizc', 'cmww38j380075rdv7bjh1uhrx', 'JUMLAH P', 'P', 'subtotal', 40, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 5118, 657.67, 1604, 128, 24333741.301, 0, 21443857, 39165995002, 0, NULL, 39187438859, 1610),
  ('cmww38j39008brdv7uncgddn5', 'cmww38j380075rdv7bjh1uhrx', 'T / TM > 200 kVA s.d <30.000 kVA', 'T', 'detail', 41, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, 0),
  ('cmww38j39008crdv7cjf7zojm', 'cmww38j380075rdv7bjh1uhrx', 'T / TT 30.000 kVA keatas', 'T', 'detail', 42, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, 0),
  ('cmww38j39008drdv7r8ollp7e', 'cmww38j380075rdv7bjh1uhrx', 'C / TR s.d 200 kVA', 'C', 'detail', 43, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 22558, 67.67, 1436, 3, 5010, 0, 0, 7213350, 0, NULL, 7213350, 1440),
  ('cmww38j39008erdv73z838rdh', 'cmww38j380075rdv7bjh1uhrx', 'C / TM > 200 kVA s.d <30.000 kVA', 'C', 'detail', 44, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, 0),
  ('cmww38j39008frdv7bbr16q1k', 'cmww38j380075rdv7bjh1uhrx', 'C / TT 30.000 kVA keatas', 'C', 'detail', 45, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, 0),
  ('cmww38j39008grdv7pn76vgi7', 'cmww38j380075rdv7bjh1uhrx', 'L / TR s.d 200 kVA', 'L', 'detail', 46, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 5603, 694.37, 1918, 124, 1094820.888, 0, 0, 2199574711, 0, NULL, 2199574711, 2009),
  ('cmww38j39008hrdv7at7r2ma0', 'cmww38j380075rdv7bjh1uhrx', 'L / TM > 200 kVA s.d <30.000 kVA', 'L', 'detail', 47, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 907776, 0, 692, 1162, 0, 1308710, 2197574, NULL, 3506284, 5067),
  ('cmww38j39008irdv7kr0u23fy', 'cmww38j380075rdv7bjh1uhrx', 'L / TT 30.000 kVA keatas', 'L', 'detail', 48, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL, 0, 0),
  ('cmww38j39008jrdv7t9jgwyru', 'cmww38j380075rdv7bjh1uhrx', 'JUMLAH', NULL, 'total', 49, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 1651, 180.05, 1109, 109, 1151374542.69, 2771109, 13063119915, 1257022846645, 2967424874, NULL, 1273053391434, 1106);
INSERT INTO "Eis" (id, "laporanId", "namaFile", "iii07NormalPlg", "iii07NormalTot", "subTotal1Plg", "subTotal1Kwh", "subTotal1Tot", "subTotal2Plg", "subTotal2Kwh", "subTotal2Tot", "nettoPlg", "nettoKwh", "nettoTot", "iii09Hal1Plg", "iii09Hal1Kwh", "iii09Hal1Beban", "iii09Hal1KwhRp", "iii09Hal1KvarhRp", "iii09Hal1Tot", "selisihPlg", "selisihKwh", "selisihTot", "ytdLaluPlg", "ytdLaluKwh", "ytdLaluTot", "ytdIniPlg", "ytdIniKwh", "ytdIniTot", "penerimaanRealKwh", "penerimaanRealTot", "saldoDiMukaTot", "lpbSkdirTot", "tokenPpobTot") VALUES
  ('cmww38j3a008krdv7yhalrzlr', 'cmww38j2x0001rdv75cmf9aro', 'EIS OKTOBER 2026.xls', 264407, 81020508645, 687140, 123729690.782, 137433999822, 0, 13214, 263577213, 687140, 123716476.782, 137170422609, 687140, 123716476.782, 1304131035, 135641636515, 224655059, 137170422609, 0, 0, 0, 684144, 1027658065.908, 1135882968825, 687140, 1151374542.69, 1273053391434, 58717891.021, 67107125213, 11606044440, 55501080773, 55295979125);
INSERT INTO "EisBaris" ("id", "eisId", "nomor", "keterangan", "seksi", "jmlPlg", "jmlDaya", "jmlKwh", "kelBkvarh", "rpBeban", "rpKwh", "rpKvarh", "rpPtl") VALUES
  ('cmww38j3a008lrdv7gjosdv87', 'cmww38j3a008krdv7yhalrzlr', 1, 'TUL III-07 (11)', 'PENETAPAN', 264407, 499984225, 74712857, 210467, 1279418349, 79517343013, 223747283, 81020508645),
  ('cmww38j3a008mrdv79idwp8jh', 'cmww38j3a008krdv7yhalrzlr', 2, 'TUL III-07 (13)', 'PENETAPAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3a008nrdv7yfy97mq9', 'cmww38j3a008krdv7yhalrzlr', 4, 'Penetapan Ulang Angsuran Sorek (Jt Tempo)', 'PENETAPAN', 0, 0, 0, 0, 0, 223639120, 0, 223639120),
  ('cmww38j3a008ordv7bes3q7lk', 'cmww38j3a008krdv7yhalrzlr', 5, 'Angsuran P2TL', 'PENETAPAN', 0, 0, 0, 0, 0, 223639120, 0, 223639120),
  ('cmww38j3a008prdv770bxh47v', 'cmww38j3a008krdv7yhalrzlr', 6, 'Angsuran TS KWH Numpuk', 'PENETAPAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3a008qrdv7vrk1n1vf', 'cmww38j3a008krdv7yhalrzlr', 7, 'Angsuran TS KWH Import', 'PENETAPAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3a008rrdv7pfjiug4p', 'cmww38j3a008krdv7yhalrzlr', 8, 'Perbaikan Rekening (DKRP Baru / MEMO3)', 'PENETAPAN', 25, 33550, 1473, 0, 163035, 1668686, 0, 1831721),
  ('cmww38j3a008srdv7mcw29epj', 'cmww38j3a008krdv7yhalrzlr', 9, 'Penetapan Ulang Angsuran DKRP (Jt Tempo)', 'PENETAPAN', 0, 0, 0, 0, 0, 153830, 0, 153830),
  ('cmww38j3b008trdv7sxjntt83', 'cmww38j3a008krdv7yhalrzlr', 10, 'Angsuran P2TL', 'PENETAPAN', 0, 0, 0, 0, 0, 153830, 0, 153830),
  ('cmww38j3b008urdv7lhfy9uwq', 'cmww38j3a008krdv7yhalrzlr', 11, 'Angsuran TS KWH Numpuk', 'PENETAPAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b008vrdv7tjnze4k5', 'cmww38j3a008krdv7yhalrzlr', 12, 'Angsuran TS KWH Import', 'PENETAPAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b008wrdv7wfcd0bkc', 'cmww38j3a008krdv7yhalrzlr', 13, 'Penetapan Ulang Angsuran Sorek Susulan', 'PENETAPAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b008xrdv7gqn4yvus', 'cmww38j3a008krdv7yhalrzlr', 14, 'Angsuran P2TL', 'PENETAPAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b008yrdv7sy535jo2', 'cmww38j3a008krdv7yhalrzlr', 15, 'Angsuran TS KWH Numpuk', 'PENETAPAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b008zrdv7v7q11vqx', 'cmww38j3a008krdv7yhalrzlr', 16, 'Penetapan TS P2TL', 'PENETAPAN', 0, 0, 797517, 0, 24846426, 458349928, 0, 483196354),
  ('cmww38j3b0090rdv7hy1s30dm', 'cmww38j3a008krdv7yhalrzlr', 17, 'Angsuran P2TL (SPH Baru)', 'PENETAPAN', 0, 0, 0, 0, 0, 195410703, 0, 195410703),
  ('cmww38j3b0091rdv7b4xj3q8u', 'cmww38j3a008krdv7yhalrzlr', 18, 'Angsuran P2TL (SPH Baru) Prabayar (SATELLITE)', 'PENETAPAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b0092rdv7qqpg2v53', 'cmww38j3a008krdv7yhalrzlr', 19, 'DP / Tunai P2TL', 'PENETAPAN', 0, 0, 797517, 0, 24846426, 262939225, 0, 287785651),
  ('cmww38j3b0093rdv7ohtors8t', 'cmww38j3a008krdv7yhalrzlr', 20, 'Angsuran TOKEN P2TL (SATELLITE)', 'PENETAPAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b0094rdv716dgq19s', 'cmww38j3a008krdv7yhalrzlr', 21, 'Penetapan TS KwH', 'PENETAPAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b0095rdv7qkena5k9', 'cmww38j3a008krdv7yhalrzlr', 22, 'Angsuran TS KWH Numpuk', 'PENETAPAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b0096rdv73sjvu858', 'cmww38j3a008krdv7yhalrzlr', 23, 'DP / Tunai TS KWH Numpuk', 'PENETAPAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b0097rdv7jnrr63t2', 'cmww38j3a008krdv7yhalrzlr', 24, 'Stand Bongkar LPB (I-06/NTL) KDBIAYA 530', 'PENETAPAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b0098rdv7zkrdqaxz', 'cmww38j3a008krdv7yhalrzlr', 25, 'Angsuran TS KWH Prabayar (SATELLITE)', 'PENETAPAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b0099rdv7gt18iuq6', 'cmww38j3a008krdv7yhalrzlr', 26, 'Angsuran TOKEN TS KWH (SATELLITE)', 'PENETAPAN', 0, 0, 0, 0, 0, 0, 0, 0);
INSERT INTO "EisBaris" ("id", "eisId", "nomor", "keterangan", "seksi", "jmlPlg", "jmlDaya", "jmlKwh", "kelBkvarh", "rpBeban", "rpKwh", "rpKvarh", "rpPtl") VALUES
  ('cmww38j3b009ardv7nebrh7pg', 'cmww38j3a008krdv7yhalrzlr', 27, 'Penetapan KwH Stand Bongkar', 'PENETAPAN', 0, 0, 0, 0, 0, 44884498, 0, 44884498),
  ('cmww38j3b009brdv7n9yylil9', 'cmww38j3a008krdv7yhalrzlr', 28, 'Stand Bongkar LPB (I-06/NTL) KDBIAYA 534', 'PENETAPAN', 0, 0, 0, 0, 0, 22442249, 0, 22442249),
  ('cmww38j3b009crdv7phagfdfu', 'cmww38j3a008krdv7yhalrzlr', 29, 'Stand Bongkar LPB (I-06/NTL) KDBIAYA 534 (SATELLITE)', 'PENETAPAN', 0, 0, 0, 0, 0, 22442249, 0, 22442249),
  ('cmww38j3b009drdv7mgdu51aw', 'cmww38j3a008krdv7yhalrzlr', 30, 'Stand Bongkar Permohonan Bongkar', 'PENETAPAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b009erdv7gi3qddo4', 'cmww38j3a008krdv7yhalrzlr', 31, 'Stand Bongkar LPB ANGS TOKEN (SATELLITE)', 'PENETAPAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b009frdv7215ufikr', 'cmww38j3a008krdv7yhalrzlr', 32, 'Penetapan Cicilan BP', 'PENETAPAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b009grdv7ch0aaa8z', 'cmww38j3a008krdv7yhalrzlr', 33, 'PESTA Tunai (Non Taglis)', 'PENETAPAN', 0, 0, 50185, 0, 0, 99037251, 0, 99037251),
  ('cmww38j3b009hrdv79qgekp6z', 'cmww38j3a008krdv7yhalrzlr', 34, 'Suplisi PESTA (Non Taglis)', 'PENETAPAN', 0, 0, 1066, 0, 0, 2103666, 0, 2103666),
  ('cmww38j3b009irdv76uxn0q9m', 'cmww38j3a008krdv7yhalrzlr', 35, 'PESTA Non Tunai', 'PENETAPAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b009jrdv77t14c5ow', 'cmww38j3a008krdv7yhalrzlr', 36, 'Tunai KWH TUL I-14 (Cash Basis)', 'PENETAPAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b009krdv7gpve683n', 'cmww38j3a008krdv7yhalrzlr', 37, 'Angsuran Solusi Capping', 'PENETAPAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b009lrdv7pirv15fa', 'cmww38j3a008krdv7yhalrzlr', 38, 'PRA BAYAR (Stand Bongkar yg di Lunas oleh UJL)', 'PENETAPAN', 0, 0, 37985, 0, 0, 27842274, 0, 27842274),
  ('cmww38j3b009mrdv7tscn30xo', 'cmww38j3a008krdv7yhalrzlr', 39, 'Penetapan TS KWH Import', 'PENETAPAN', 0, 0, 0, 480, 0, 0, 907776, 907776),
  ('cmww38j3b009nrdv7775qd5v7', 'cmww38j3a008krdv7yhalrzlr', 40, 'Tunai KWH-Pengisian Ulang Daya SPKLU', 'PENETAPAN', 0, 0, 11680.782, 0, 0, 28813914, 0, 28813914),
  ('cmww38j3b009ordv70pg1nhr6', 'cmww38j3a008krdv7yhalrzlr', 41, 'Tunai KWH-Pengisian Ulang Daya SPKLU R2', 'PENETAPAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b009prdv7onenk758', 'cmww38j3a008krdv7yhalrzlr', 42, 'Pembukuan Transaksi Bulan Lalu', 'PENETAPAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b009qrdv7kyuyfk35', 'cmww38j3a008krdv7yhalrzlr', 43, 'PRA BAYAR (SKDIR 367)', 'PENETAPAN', 422733, 634625400, 48116927, 0, 0, 55501080773, 0, 55501080773),
  ('cmww38j3b009rrdv7an35gdds', 'cmww38j3a008krdv7yhalrzlr', 44, 'SUB TOTAL 1 ( + )', 'REKONSILIASI', 687140, 1134609625, 123729690.782, 210947, 1304427810, 135904916953, 224655059, 137433999822),
  ('cmww38j3b009srdv70kc19dlr', 'cmww38j3a008krdv7yhalrzlr', 46, 'Pembatalan Rekening (MEMO4)', 'PENGURANGAN', 25, 33550, 1303, 0, 102150, 1590495, 0, 1692645),
  ('cmww38j3b009trdv7z15kfbdj', 'cmww38j3a008krdv7yhalrzlr', 47, 'Pembatalan Angsuran DKRP Lama (Jt Tempo)', 'PENGURANGAN', 0, 0, 0, 0, 0, 76917, 0, 76917),
  ('cmww38j3b009urdv7f4n3jxqg', 'cmww38j3a008krdv7yhalrzlr', 48, 'Angsuran P2TL', 'PENGURANGAN', 0, 0, 0, 0, 0, 76917, 0, 76917),
  ('cmww38j3b009vrdv7f3web8p9', 'cmww38j3a008krdv7yhalrzlr', 49, 'Angsuran TS KWH Numpuk', 'PENGURANGAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b009wrdv7sc31pieh', 'cmww38j3a008krdv7yhalrzlr', 50, 'Angsuran TS KWH Import', 'PENGURANGAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b009xrdv7padijpxq', 'cmww38j3a008krdv7yhalrzlr', 51, 'Batal Murni Rekening', 'PENGURANGAN', 107, 124400, 11911, 0, 194625, 15454744, 0, 15649369),
  ('cmww38j3b009yrdv7ak35a1gx', 'cmww38j3a008krdv7yhalrzlr', 52, 'Pembatalan Angsuran Rekening Batal Murni', 'PENGURANGAN', 0, 0, 0, 0, 0, 0, 0, 0);
INSERT INTO "EisBaris" ("id", "eisId", "nomor", "keterangan", "seksi", "jmlPlg", "jmlDaya", "jmlKwh", "kelBkvarh", "rpBeban", "rpKwh", "rpKvarh", "rpPtl") VALUES
  ('cmww38j3b009zrdv7hoy3iah6', 'cmww38j3a008krdv7yhalrzlr', 53, 'Angsuran P2TL', 'PENGURANGAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b00a0rdv7s9xzek54', 'cmww38j3a008krdv7yhalrzlr', 54, 'Angsuran TS KWH Numpuk', 'PENGURANGAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b00a1rdv78q0uqwqz', 'cmww38j3a008krdv7yhalrzlr', 55, 'Angsuran TS KWH Import', 'PENGURANGAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b00a2rdv70rufbmg4', 'cmww38j3a008krdv7yhalrzlr', 56, 'Pembatalan Murni P2TL', 'PENGURANGAN', 0, 0, 0, 0, 0, 223639120, 0, 223639120),
  ('cmww38j3b00a3rdv7sh0olmud', 'cmww38j3a008krdv7yhalrzlr', 57, 'Batal Murni P2TL Sorek', 'PENGURANGAN', 0, 0, 0, 0, 0, 223639120, 0, 223639120),
  ('cmww38j3b00a4rdv7bct8pcfm', 'cmww38j3a008krdv7yhalrzlr', 58, 'Batal Murni Angsuran P2TL', 'PENGURANGAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b00a5rdv7xqsmy5iz', 'cmww38j3a008krdv7yhalrzlr', 59, 'Batal Murni Angsuran Prabayar (SATELLITE)', 'PENGURANGAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b00a6rdv79my387bu', 'cmww38j3a008krdv7yhalrzlr', 60, 'Batal Murni Angsuran P2TL TOKEN (SATELLITE)', 'PENGURANGAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b00a7rdv7qmqnayrn', 'cmww38j3a008krdv7yhalrzlr', 61, 'Pembatalan Murni TS KwH', 'PENGURANGAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b00a8rdv79ukk072s', 'cmww38j3a008krdv7yhalrzlr', 62, 'Batal Murni TS KwH Sorek', 'PENGURANGAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b00a9rdv7p88jpqor', 'cmww38j3a008krdv7yhalrzlr', 63, 'Batal Murni Angsuran TS KwH', 'PENGURANGAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b00aardv7wk7p9qkb', 'cmww38j3a008krdv7yhalrzlr', 64, 'Batal Murni Angsuran TS KwH (SATELLITE)', 'PENGURANGAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b00abrdv7rtl7qqxd', 'cmww38j3a008krdv7yhalrzlr', 65, 'Batal Murni Angsuran TOKEN TS KwH (SATELLITE)', 'PENGURANGAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b00acrdv7jkcdtc3w', 'cmww38j3a008krdv7yhalrzlr', 66, 'Pembatalan Murni Cicilan BP / UJL', 'PENGURANGAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b00adrdv71sn0szpv', 'cmww38j3a008krdv7yhalrzlr', 67, 'Pembatalan Angsuran Belum Jatuh Tempo Mutasi N', 'PENGURANGAN', 0, 0, 0, 0, 0, 76913, 0, 76913),
  ('cmww38j3b00aerdv7462s10ik', 'cmww38j3a008krdv7yhalrzlr', 68, 'Restitusi KWH (Rekening tidak wajar)', 'PENGURANGAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b00afrdv7um9dqcf9', 'cmww38j3a008krdv7yhalrzlr', 69, 'Restitusi Permohonan PESTA', 'PENGURANGAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b00agrdv7t3hqkuyq', 'cmww38j3a008krdv7yhalrzlr', 70, 'Restitusi Penyesuaian TTL PESTA', 'PENGURANGAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b00ahrdv7likdjve9', 'cmww38j3a008krdv7yhalrzlr', 71, 'Pembatalan Murni TS KWH Import', 'PENGURANGAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b00airdv70g8aa0js', 'cmww38j3a008krdv7yhalrzlr', 72, 'Batal Murni TS KWH Import Sorek', 'PENGURANGAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b00ajrdv7818y162x', 'cmww38j3a008krdv7yhalrzlr', 73, 'Batal Murni Angsuran TS KWH Import', 'PENGURANGAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b00akrdv713uinntt', 'cmww38j3a008krdv7yhalrzlr', 74, 'Pembatalan Murni Stand Bongkar LPB', 'PENGURANGAN', 0, 0, 0, 0, 0, 22442249, 0, 22442249),
  ('cmww38j3b00alrdv708wptm1b', 'cmww38j3a008krdv7yhalrzlr', 75, 'Batal Murni Stand Bongkar LPB Sorek', 'PENGURANGAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b00amrdv7j7pxmi4c', 'cmww38j3a008krdv7yhalrzlr', 76, 'Batal Murni Angsuran Stand Bongkar LPB', 'PENGURANGAN', 0, 0, 0, 0, 0, 22442249, 0, 22442249),
  ('cmww38j3b00anrdv730b9cpgs', 'cmww38j3a008krdv7yhalrzlr', 77, 'Batal Murni Angsuran Stand Bongkar LPB (SATELLITE)', 'PENGURANGAN', 0, 0, 0, 0, 0, 0, 0, 0);
INSERT INTO "EisBaris" ("id", "eisId", "nomor", "keterangan", "seksi", "jmlPlg", "jmlDaya", "jmlKwh", "kelBkvarh", "rpBeban", "rpKwh", "rpKvarh", "rpPtl") VALUES
  ('cmww38j3b00aordv71e0qwhwm', 'cmww38j3a008krdv7yhalrzlr', 78, 'Batal Murni Angs TOKEN Stand Bongkar LPB (SATELLITE)', 'PENGURANGAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b00aprdv7eivmks5f', 'cmww38j3a008krdv7yhalrzlr', 79, 'Pembukuan Transaksi Bulan Lalu', 'PENGURANGAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b00aqrdv7yuc0vor4', 'cmww38j3a008krdv7yhalrzlr', 80, 'SUB TOTAL 2 ( - )', 'REKONSILIASI', 0, 0, 13214, 0, 296775, 263280438, 0, 263577213),
  ('cmww38j3b00arrdv7vo8zblvn', 'cmww38j3a008krdv7yhalrzlr', 81, 'RUMUS (SUBTOTAL 1-2)', 'REKONSILIASI', 687140, 1134609625, 123716476.782, 210947, 1304131035, 135641636515, 224655059, 137170422609),
  ('cmww38j3b00asrdv7sd3vgz0m', 'cmww38j3a008krdv7yhalrzlr', 82, 'TUL III-09 (HAL 1)', 'REKONSILIASI', 687140, 1134609625, 123716476.782, 210947, 1304131035, 135641636515, 224655059, 137170422609),
  ('cmww38j3b00atrdv7ewwu9jws', 'cmww38j3a008krdv7yhalrzlr', 83, 'SELISIH', 'REKONSILIASI', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b00aurdv78e5ibr3u', 'cmww38j3a008krdv7yhalrzlr', 84, 'TUL III-09 (HAL 2 BLN LALU)', 'REKONSILIASI', 684144, 1127376675, 1027658065.908, 2560162, 11758988880, 1121381210130, 2742769815, 1135882968825),
  ('cmww38j3b00avrdv7oqevc6aj', 'cmww38j3a008krdv7yhalrzlr', 85, 'TUL III-09 (HAL 2 BLN INI)', 'REKONSILIASI', 687140, 1134609625, 1151374542.69, 2771109, 13063119915, 1257022846645, 2967424874, 1273053391434),
  ('cmww38j3b00awrdv7r98yapkd', 'cmww38j3a008krdv7yhalrzlr', 89, 'SALDO AWAL', 'CATATAN_LPB', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  ('cmww38j3b00axrdv76f6va101', 'cmww38j3a008krdv7yhalrzlr', 90, 'PRA BAYAR (Saldo Bulan Lalu)', 'CATATAN_LPB', 240091, 2328650, 10600964.021, 0, 0, 11606044440, 0, 11606044440),
  ('cmww38j3b00ayrdv7y0hbtm3n', 'cmww38j3a008krdv7yhalrzlr', 92, 'PRA BAYAR (Pembelian Token PPOB)', 'PENETAPAN', 810887, 2696950, 47891378.9, 0, 0, 55295979125, 0, 55295979125),
  ('cmww38j3b00azrdv7mjn4vc07', 'cmww38j3a008krdv7yhalrzlr', 93, 'PRA BAYAR (Biaya Stroom LPB I-06/Nontaglis - Non Pesta)', 'PENETAPAN', 4284, 894900, 164848.66, 0, 0, 164155388, 0, 164155388),
  ('cmww38j3b00b0rdv7xlkfvo81', 'cmww38j3a008krdv7yhalrzlr', 94, 'PRA BAYAR (PESTA)', 'PENETAPAN', 112, 46400, 11724, 0, 0, 23136409, 0, 23136409),
  ('cmww38j3b00b1rdv73q1148ny', 'cmww38j3a008krdv7yhalrzlr', 95, 'PRA BAYAR (Free Issue Komp UJL Migrasi LPB > Stand Bongkar)', 'PENETAPAN', 169, 122200, 15550.64, 0, 0, 21155447, 0, 21155447),
  ('cmww38j3b00b2rdv7klvcligz', 'cmww38j3a008krdv7yhalrzlr', 96, 'PRA BAYAR (Transaksi Bulan Lalu)', 'PENETAPAN', 1220, 394800, 35635.92, 0, 0, 0, 0, 0),
  ('cmww38j3b00b3rdv7uetm9vka', 'cmww38j3a008krdv7yhalrzlr', 97, 'PRA BAYAR (KOMPENSASI TMP)', 'PENETAPAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b00b4rdv7soql2asu', 'cmww38j3a008krdv7yhalrzlr', 98, 'PRA BAYAR (Diskon EV Charging)', 'PENETAPAN', 12, 36300, 159.3, 0, 0, 0, 0, 0),
  ('cmww38j3b00b5rdv7cvabfpdj', 'cmww38j3a008krdv7yhalrzlr', 99, 'PRA BAYAR (Token Pengembalian)', 'PENETAPAN', 876, 1941300, 80839.53, 0, 0, 0, 0, 0),
  ('cmww38j3b00b6rdv7rs7fi59c', 'cmww38j3a008krdv7yhalrzlr', 100, 'PRA BAYAR (Lebih Bayar Kompor)', 'PENETAPAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b00b7rdv7kroblty8', 'cmww38j3a008krdv7yhalrzlr', 101, 'PRA BAYAR (Pesta Non Pelanggan)', 'PENETAPAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b00b8rdv7cc8dw2oe', 'cmww38j3a008krdv7yhalrzlr', 103, 'PRA BAYAR (Transaksi Bulan Lalu Minus)', 'PENGURANGAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b00b9rdv7uurn96s7', 'cmww38j3a008krdv7yhalrzlr', 104, 'RESTITUSI TOKEN', 'PENGURANGAN', 906, 343550, 83209.95, 0, 0, 3345596, 0, 3345596),
  ('cmww38j3b00bardv77pi2cdel', 'cmww38j3a008krdv7yhalrzlr', 105, 'TOKEN SISA YANG DIKONVERSI KE PRR', 'PENGURANGAN', 0, 0, 0, 0, 0, 0, 0, 0),
  ('cmww38j3b00bbrdv752gi0lk9', 'cmww38j3a008krdv7yhalrzlr', 106, 'TOTAL CATATAN LPB (PENERIMAAN REAL)', 'PENGURANGAN', 1058557, 8805050, 58717891.021, 0, 0, 67107125213, 0, 67107125213),
  ('cmww38j3b00bcrdv7c8ikh8hr', 'cmww38j3a008krdv7yhalrzlr', 107, 'PRA BAYAR (Saldo Penerimaan diMuka SKDIR367)', 'PENGURANGAN', 240091, 2328650, 10600964.021, 0, 0, 11606044440, 0, 11606044440);
INSERT INTO "EisBaris" ("id", "eisId", "nomor", "keterangan", "seksi", "jmlPlg", "jmlDaya", "jmlKwh", "kelBkvarh", "rpBeban", "rpKwh", "rpKvarh", "rpPtl") VALUES
  ('cmww38j3b00bdrdv7072nu0qn', 'cmww38j3a008krdv7yhalrzlr', 109, 'PRA BAYAR (Laporan TUL III-09 SKDIR367)', 'REKONSILIASI', 422733, 634625400, 48116927, 0, 0, 55501080773, 0, 55501080773);


-- ============================================================================
--  TAMBAH TABEL KINERJA KPI (Kontrak Manajemen 2026) — Portal TUL III-09
--  Jalankan di: Supabase Dashboard > SQL Editor > New query > Run
--  Aman dijalankan berulang (tidak menghapus data lama apa pun).
--  Isi: 3 tabel baru — KinerjaUnit, KinerjaKpi, KinerjaRealisasi
--  Setelah dijalankan, portal otomatis meng-seed 6 unit (UP3 + 5 ULP) dan
--  seluruh KPI + target + realisasi s.d. Oktober saat halaman kinerja dibuka.
-- ============================================================================

-- ============================= KinerjaUnit =============================
CREATE TABLE IF NOT EXISTS "KinerjaUnit" (
    "id"   TEXT NOT NULL,
    "kode" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "tipe" TEXT NOT NULL,

    CONSTRAINT "KinerjaUnit_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "KinerjaUnit_kode_key" ON "KinerjaUnit"("kode");

-- ============================= KinerjaKpi ==============================
CREATE TABLE IF NOT EXISTS "KinerjaKpi" (
    "id"          TEXT NOT NULL,
    "unitId"      TEXT NOT NULL,
    "urutan"      INTEGER NOT NULL,
    "no"          TEXT,
    "nama"        TEXT NOT NULL,
    "polaritas"   TEXT,
    "satuan"      TEXT,
    "bobot"       DOUBLE PRECISION,
    "targetTahun" DOUBLE PRECISION,
    "targetBulan" JSONB,

    CONSTRAINT "KinerjaKpi_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "KinerjaKpi_unitId_idx" ON "KinerjaKpi"("unitId");

-- ========================== KinerjaRealisasi ===========================
CREATE TABLE IF NOT EXISTS "KinerjaRealisasi" (
    "id"        TEXT NOT NULL,
    "kpiId"     TEXT NOT NULL,
    "bulan"     INTEGER NOT NULL,
    "nilai"     DOUBLE PRECISION NOT NULL,
    "oleh"      TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KinerjaRealisasi_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "KinerjaRealisasi_kpiId_bulan_key" ON "KinerjaRealisasi"("kpiId", "bulan");
CREATE INDEX IF NOT EXISTS "KinerjaRealisasi_kpiId_idx" ON "KinerjaRealisasi"("kpiId");

-- ============================ Relasi (FK) ==============================
-- Tambahkan foreign key hanya bila belum ada (aman dijalankan ulang)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'KinerjaKpi_unitId_fkey'
    ) THEN
        ALTER TABLE "KinerjaKpi"
            ADD CONSTRAINT "KinerjaKpi_unitId_fkey"
            FOREIGN KEY ("unitId") REFERENCES "KinerjaUnit"("id")
            ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'KinerjaRealisasi_kpiId_fkey'
    ) THEN
        ALTER TABLE "KinerjaRealisasi"
            ADD CONSTRAINT "KinerjaRealisasi_kpiId_fkey"
            FOREIGN KEY ("kpiId") REFERENCES "KinerjaKpi"("id")
            ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- ============================ SELESAI ==================================
-- Verifikasi cepat: harus mengembalikan nama 3 tabel di atas.
SELECT table_name FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN ('KinerjaUnit', 'KinerjaKpi', 'KinerjaRealisasi')
ORDER BY table_name;
