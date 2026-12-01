-- ============================================================================
--  TAMBAH TABEL TAUTAN SPREADSHEET — Portal TUL III-09 (fitur "Konek Sheets")
--  Jalankan di: Supabase Dashboard > SQL Editor > New query > Run
--  Aman dijalankan berulang, tidak menghapus data apa pun.
--  Fungsi: menyimpan tautan Google Sheets sebagai bahan evaluasi tambahan,
--          bisa dipakai lintas tahun (kolom tahun + kategori).
-- ============================================================================

CREATE TABLE IF NOT EXISTS "SpreadsheetLink" (
    "id"         TEXT NOT NULL,
    "judul"      TEXT NOT NULL,
    "url"        TEXT NOT NULL,
    "docId"      TEXT,
    "gid"        TEXT,
    "tahun"      INTEGER,
    "kategori"   TEXT,
    "keterangan" TEXT,
    "oleh"       TEXT,
    "aktif"      BOOLEAN NOT NULL DEFAULT true,
    "createdAt"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SpreadsheetLink_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "SpreadsheetLink_tahun_idx" ON "SpreadsheetLink"("tahun");
CREATE INDEX IF NOT EXISTS "SpreadsheetLink_kategori_idx" ON "SpreadsheetLink"("kategori");

-- Verifikasi cepat: harus mengembalikan 1 baris "SpreadsheetLink".
SELECT table_name FROM information_schema.tables
WHERE table_schema = 'public' AND table_name = 'SpreadsheetLink';
