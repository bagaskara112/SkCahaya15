-- ========================================================
-- SISTEM KASIR CAHAYA 15
-- MIGRATION 002: PERMISSION GRANTS & ADMIN REGISTRATION
-- Jalankan file ini di Supabase SQL Editor (tombol Run)
-- ========================================================

-- 1. Berikan hak akses skema public ke role API Supabase
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- 2. Berikan hak akses penuh ke semua tabel dan sequence
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL ROUTINES IN SCHEMA public TO anon, authenticated, service_role;

-- 3. Atur hak akses otomatis untuk tabel baru di masa mendatang
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON ROUTINES TO anon, authenticated, service_role;

-- 4. Daftarkan akun pemilik 'cahaya15' ke tabel admin
INSERT INTO public.admin (auth_user_id, username, nama)
VALUES (
    'eb90a66e-6c10-4207-afb3-217b8c7b955f',
    'cahaya15',
    'Pemilik Toko Cahaya 15'
)
ON CONFLICT (auth_user_id) DO UPDATE
SET username = EXCLUDED.username, nama = EXCLUDED.nama;

-- 5. Pastikan fungsi keamanan dapat diakses
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.checkout_transaksi(TEXT, NUMERIC, JSONB, UUID) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.batalkan_transaksi(UUID, TEXT, UUID) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.tambah_barang_masuk(UUID, NUMERIC, TIMESTAMPTZ, TEXT, UUID) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.sesuaikan_stok(UUID, NUMERIC, TEXT, UUID) TO authenticated, service_role;
