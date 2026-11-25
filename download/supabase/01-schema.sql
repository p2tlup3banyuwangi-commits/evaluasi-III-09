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

