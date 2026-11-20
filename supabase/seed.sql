-- ========================================================
-- SISTEM KASIR CAHAYA 15
-- SEED DATA DEMO (PRODUK CONTOH TOKO SEMBAKO)
-- Catatan: Data ini adalah data demonstrasi / testing.
-- ========================================================

-- Pastikan ada produk demo untuk pengujian awal
INSERT INTO public.produk (barcode, barcode_type, nama_produk, harga_modal, harga_jual, satuan, allow_decimal, stok, stok_minimum, is_active)
VALUES
    ('8992388123456', 'FACTORY', 'Aqua Galon 19 Liter', 21000.00, 25000.00, 'unit', false, 24, 5, true),
    ('8999999500012', 'FACTORY', 'Minyak Goreng Bimoli 2 Liter', 32000.00, 36000.00, 'botol', false, 18, 4, true),
    ('8998866200234', 'FACTORY', 'Indomie Goreng Original 85g', 2800.00, 3500.00, 'bungkus', false, 120, 20, true),
    ('8991001100201', 'FACTORY', 'Gula Pasir Gulaku Kuning 1 kg', 16500.00, 18500.00, 'pack', false, 30, 5, true),
    ('KC-INT-00000001', 'INTERNAL', 'Beras Ramos Super (Curah / Timbang)', 13000.00, 15000.00, 'kg', true, 50.000, 10.000, true),
    ('KC-INT-00000002', 'INTERNAL', 'Telur Ayam Negeri (Curah / Timbang)', 24000.00, 28000.00, 'kg', true, 25.500, 5.000, true),
    ('8993175101019', 'FACTORY', 'Kopi Kapal Api Spesial Mix 24g', 1500.00, 2000.00, 'bungkus', false, 60, 15, true),
    ('8998866100107', 'FACTORY', 'Teh Celup Sosro Isi 30', 6500.00, 8000.00, 'dus', false, 15, 3, true),
    ('8999999195010', 'FACTORY', 'Sabun Mandi Lifebuoy Total 10 110g', 3800.00, 4800.00, 'pcs', false, 40, 10, true),
    ('KC-INT-00000003', 'INTERNAL', 'Bawang Merah Lokal (Timbang)', 28000.00, 34000.00, 'kg', true, 12.000, 3.000, true)
ON CONFLICT (barcode) DO NOTHING;
