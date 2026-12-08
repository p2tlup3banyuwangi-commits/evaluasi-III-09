-- =====================================================================
-- KEAMANAN SUPABASE — jalankan SEKALI di SQL Editor (Supabase Dashboard)
-- =====================================================================
-- Masalah: tabel di schema "public" tanpa Row Level Security (RLS) bisa
-- dibaca & DIUBAH lewat REST API Supabase memakai anon key (kunci ini
-- bersifat publik). Tabel "User" berisi hash password.
--
-- Aplikasi ini TIDAK memakai supabase-js: ia terhubung langsung lewat Prisma
-- (DATABASE_URL, role "postgres" yang melewati RLS). Jadi mengaktifkan RLS
-- tanpa policy = menutup akses REST publik tanpa mengganggu aplikasi.
-- =====================================================================

DO $$
DECLARE
  r record;
BEGIN
  FOR r IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', r.tablename);
    EXECUTE format('REVOKE ALL ON TABLE public.%I FROM anon, authenticated', r.tablename);
  END LOOP;
END $$;

-- Pastikan tabel baru di masa depan juga tidak terbuka untuk anon/authenticated
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated;

-- Verifikasi: semua baris harus rowsecurity = true
SELECT tablename, rowsecurity FROM pg_tables WHERE schemaname = 'public' ORDER BY 1;
