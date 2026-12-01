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
