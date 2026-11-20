-- ========================================================
-- SISTEM KASIR CAHAYA 15
-- MIGRATION 001: INITIAL SCHEMA & ATOMIC RPC FUNCTIONS
-- ========================================================

-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- --------------------------------------------------------
-- 1. TABEL ADMIN
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    auth_user_id UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    username TEXT UNIQUE NOT NULL,
    nama TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Trigger updated_at admin
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_admin_updated_at ON public.admin;
CREATE TRIGGER trigger_admin_updated_at
    BEFORE UPDATE ON public.admin
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- --------------------------------------------------------
-- 2. TABEL PRODUK
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.produk (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    barcode TEXT UNIQUE NOT NULL,
    barcode_type TEXT NOT NULL DEFAULT 'FACTORY' CHECK (barcode_type IN ('FACTORY', 'INTERNAL')),
    nama_produk TEXT NOT NULL,
    harga_modal NUMERIC(14,2) NOT NULL CHECK (harga_modal >= 0),
    harga_jual NUMERIC(14,2) NOT NULL CHECK (harga_jual >= 0),
    satuan TEXT NOT NULL,
    allow_decimal BOOLEAN NOT NULL DEFAULT false,
    stok NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK (stok >= 0),
    stok_minimum NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK (stok_minimum >= 0),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trigger_produk_updated_at ON public.produk;
CREATE TRIGGER trigger_produk_updated_at
    BEFORE UPDATE ON public.produk
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS idx_produk_barcode ON public.produk(barcode);
CREATE INDEX IF NOT EXISTS idx_produk_nama ON public.produk(nama_produk);
CREATE INDEX IF NOT EXISTS idx_produk_active ON public.produk(is_active);

-- --------------------------------------------------------
-- 3. TABEL PENJUALAN
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.penjualan (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    no_faktur TEXT UNIQUE NOT NULL,
    tanggal_transaksi TIMESTAMPTZ NOT NULL DEFAULT now(),
    nama_pembeli TEXT,
    total NUMERIC(14,2) NOT NULL CHECK (total >= 0),
    uang_diterima NUMERIC(14,2) NOT NULL CHECK (uang_diterima >= total),
    kembalian NUMERIC(14,2) NOT NULL CHECK (kembalian >= 0),
    metode_pembayaran TEXT NOT NULL DEFAULT 'TUNAI' CHECK (metode_pembayaran = 'TUNAI'),
    status TEXT NOT NULL DEFAULT 'COMPLETED' CHECK (status IN ('COMPLETED', 'CANCELLED')),
    cancelled_at TIMESTAMPTZ,
    refund_amount NUMERIC(14,2) CHECK (refund_amount IS NULL OR refund_amount >= 0),
    cancel_reason TEXT,
    admin_id UUID REFERENCES public.admin(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_penjualan_no_faktur ON public.penjualan(no_faktur);
CREATE INDEX IF NOT EXISTS idx_penjualan_tanggal ON public.penjualan(tanggal_transaksi DESC);
CREATE INDEX IF NOT EXISTS idx_penjualan_status ON public.penjualan(status);

-- --------------------------------------------------------
-- 4. TABEL DETAIL PENJUALAN (SNAPSHOT HISTORIS)
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.detail_penjualan (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    penjualan_id UUID NOT NULL REFERENCES public.penjualan(id) ON DELETE CASCADE,
    produk_id UUID NOT NULL REFERENCES public.produk(id) ON DELETE RESTRICT,
    nama_produk_saat_transaksi TEXT NOT NULL,
    barcode_saat_transaksi TEXT NOT NULL,
    satuan_saat_transaksi TEXT NOT NULL,
    jumlah NUMERIC(14,3) NOT NULL CHECK (jumlah > 0),
    harga_modal_saat_transaksi NUMERIC(14,2) NOT NULL CHECK (harga_modal_saat_transaksi >= 0),
    harga_jual_saat_transaksi NUMERIC(14,2) NOT NULL CHECK (harga_jual_saat_transaksi >= 0),
    subtotal NUMERIC(14,2) NOT NULL CHECK (subtotal >= 0)
);

CREATE INDEX IF NOT EXISTS idx_detail_penjualan_penjualan_id ON public.detail_penjualan(penjualan_id);
CREATE INDEX IF NOT EXISTS idx_detail_penjualan_produk_id ON public.detail_penjualan(produk_id);

-- --------------------------------------------------------
-- 5. TABEL MUTASI STOK
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.mutasi_stok (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    produk_id UUID NOT NULL REFERENCES public.produk(id) ON DELETE RESTRICT,
    admin_id UUID REFERENCES public.admin(id),
    tanggal TIMESTAMPTZ NOT NULL DEFAULT now(),
    jenis_mutasi TEXT NOT NULL CHECK (jenis_mutasi IN ('BARANG_MASUK', 'PENJUALAN', 'PEMBATALAN_PENJUALAN', 'PENYESUAIAN')),
    perubahan_stok NUMERIC(14,3) NOT NULL,
    stok_sebelum NUMERIC(14,3) NOT NULL,
    stok_sesudah NUMERIC(14,3) NOT NULL CHECK (stok_sesudah >= 0),
    referensi_penjualan_id UUID REFERENCES public.penjualan(id) ON DELETE SET NULL,
    keterangan TEXT
);

CREATE INDEX IF NOT EXISTS idx_mutasi_stok_produk_id ON public.mutasi_stok(produk_id);
CREATE INDEX IF NOT EXISTS idx_mutasi_stok_tanggal ON public.mutasi_stok(tanggal DESC);
CREATE INDEX IF NOT EXISTS idx_mutasi_stok_jenis ON public.mutasi_stok(jenis_mutasi);

-- --------------------------------------------------------
-- 6. GENERATOR NOMOR FAKTUR
-- Format: KC15-YYYYMMDD-XXXX (contoh: KC15-20261120-0001)
-- --------------------------------------------------------
CREATE OR REPLACE FUNCTION generate_no_faktur()
RETURNS TEXT AS $$
DECLARE
    v_prefix TEXT;
    v_date TEXT;
    v_count INT;
    v_no_faktur TEXT;
BEGIN
    v_date := to_char(now() AT TIME ZONE 'Asia/Jakarta', 'YYYYMMDD');
    v_prefix := 'KC15-' || v_date || '-';
    
    SELECT COUNT(*) + 1 INTO v_count
    FROM public.penjualan
    WHERE no_faktur LIKE v_prefix || '%';
    
    v_no_faktur := v_prefix || lpad(v_count::TEXT, 4, '0');
    RETURN v_no_faktur;
END;
$$ LANGUAGE plpgsql;

-- --------------------------------------------------------
-- 7. ATOMIC STORED PROCEDURE: CHECKOUT TRANSAKSI
-- --------------------------------------------------------
CREATE OR REPLACE FUNCTION public.checkout_transaksi(
    p_nama_pembeli TEXT,
    p_uang_diterima NUMERIC,
    p_items JSONB, -- Array of objects: [{"produk_id": "...", "jumlah": 2}]
    p_auth_user_id UUID DEFAULT auth.uid()
)
RETURNS JSONB AS $$
DECLARE
    v_admin_id UUID;
    v_penjualan_id UUID;
    v_no_faktur TEXT;
    v_total NUMERIC(14,2) := 0;
    v_kembalian NUMERIC(14,2);
    v_item RECORD;
    v_produk RECORD;
    v_subtotal NUMERIC(14,2);
    v_stok_baru NUMERIC(14,3);
BEGIN
    -- 1. Validasi admin yang login
    SELECT id INTO v_admin_id FROM public.admin WHERE auth_user_id = p_auth_user_id;
    
    -- 2. Validasi input items
    IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
        RAISE EXCEPTION 'Keranjang belanja tidak boleh kosong';
    END IF;

    -- 3. Hitung total dan validasi stok dengan lock FOR UPDATE
    FOR v_item IN SELECT * FROM jsonb_to_recordset(p_items) AS x(produk_id UUID, jumlah NUMERIC)
    LOOP
        IF v_item.jumlah <= 0 THEN
            RAISE EXCEPTION 'Jumlah item harus lebih besar dari 0';
        END IF;

        -- Lock baris produk
        SELECT * INTO v_produk FROM public.produk WHERE id = v_item.produk_id FOR UPDATE;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Produk dengan ID % tidak ditemukan', v_item.produk_id;
        END IF;

        IF NOT v_produk.is_active THEN
            RAISE EXCEPTION 'Produk % sudah dinonaktifkan', v_produk.nama_produk;
        END IF;

        -- Validasi satuan bilangan bulat jika allow_decimal = false
        IF NOT v_produk.allow_decimal AND (v_item.jumlah != trunc(v_item.jumlah)) THEN
            RAISE EXCEPTION 'Produk % dengan satuan % tidak mendukung jumlah pecahan', v_produk.nama_produk, v_produk.satuan;
        END IF;

        -- Validasi ketersediaan stok
        IF v_produk.stok < v_item.jumlah THEN
            RAISE EXCEPTION 'Stok produk % tidak mencukupi. Tersedia: %, diminta: %', v_produk.nama_produk, v_produk.stok, v_item.jumlah;
        END IF;

        v_subtotal := round(v_produk.harga_jual * v_item.jumlah, 2);
        v_total := v_total + v_subtotal;
    END LOOP;

    -- 4. Validasi pembayaran tunai
    IF p_uang_diterima < v_total THEN
        RAISE EXCEPTION 'Uang diterima (Rp %) kurang dari total belanja (Rp %)', p_uang_diterima, v_total;
    END IF;

    v_kembalian := p_uang_diterima - v_total;
    v_no_faktur := generate_no_faktur();

    -- 5. Insert penjualan
    INSERT INTO public.penjualan (
        no_faktur,
        nama_pembeli,
        total,
        uang_diterima,
        kembalian,
        metode_pembayaran,
        status,
        admin_id
    ) VALUES (
        v_no_faktur,
        NULLIF(trim(p_nama_pembeli), ''),
        v_total,
        p_uang_diterima,
        v_kembalian,
        'TUNAI',
        'COMPLETED',
        v_admin_id
    ) RETURNING id INTO v_penjualan_id;

    -- 6. Insert detail & update stok & insert mutasi stok
    FOR v_item IN SELECT * FROM jsonb_to_recordset(p_items) AS x(produk_id UUID, jumlah NUMERIC)
    LOOP
        SELECT * INTO v_produk FROM public.produk WHERE id = v_item.produk_id;
        v_subtotal := round(v_produk.harga_jual * v_item.jumlah, 2);
        v_stok_baru := v_produk.stok - v_item.jumlah;

        -- Simpan snapshot detail
        INSERT INTO public.detail_penjualan (
            penjualan_id,
            produk_id,
            nama_produk_saat_transaksi,
            barcode_saat_transaksi,
            satuan_saat_transaksi,
            jumlah,
            harga_modal_saat_transaksi,
            harga_jual_saat_transaksi,
            subtotal
        ) VALUES (
            v_penjualan_id,
            v_produk.id,
            v_produk.nama_produk,
            v_produk.barcode,
            v_produk.satuan,
            v_item.jumlah,
            v_produk.harga_modal,
            v_produk.harga_jual,
            v_subtotal
        );

        -- Kurangi stok produk
        UPDATE public.produk
        SET stok = v_stok_baru
        WHERE id = v_produk.id;

        -- Catat mutasi stok
        INSERT INTO public.mutasi_stok (
            produk_id,
            admin_id,
            jenis_mutasi,
            perubahan_stok,
            stok_sebelum,
            stok_sesudah,
            referensi_penjualan_id,
            keterangan
        ) VALUES (
            v_produk.id,
            v_admin_id,
            'PENJUALAN',
            -v_item.jumlah,
            v_produk.stok,
            v_stok_baru,
            v_penjualan_id,
            'Penjualan Faktur: ' || v_no_faktur
        );
    END LOOP;

    -- 7. Return summary hasil transaksi
    RETURN jsonb_build_object(
        'success', true,
        'penjualan_id', v_penjualan_id,
        'no_faktur', v_no_faktur,
        'total', v_total,
        'uang_diterima', p_uang_diterima,
        'kembalian', v_kembalian,
        'nama_pembeli', p_nama_pembeli
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- --------------------------------------------------------
-- 8. ATOMIC STORED PROCEDURE: PEMBATALAN TRANSAKSI
-- --------------------------------------------------------
CREATE OR REPLACE FUNCTION public.batalkan_transaksi(
    p_penjualan_id UUID,
    p_cancel_reason TEXT DEFAULT NULL,
    p_auth_user_id UUID DEFAULT auth.uid()
)
RETURNS JSONB AS $$
DECLARE
    v_admin_id UUID;
    v_penjualan RECORD;
    v_detail RECORD;
    v_produk RECORD;
    v_stok_baru NUMERIC(14,3);
BEGIN
    SELECT id INTO v_admin_id FROM public.admin WHERE auth_user_id = p_auth_user_id;

    -- 1. Lock transaksi penjualan
    SELECT * INTO v_penjualan FROM public.penjualan WHERE id = p_penjualan_id FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Transaksi dengan ID % tidak ditemukan', p_penjualan_id;
    END IF;

    IF v_penjualan.status = 'CANCELLED' THEN
        RAISE EXCEPTION 'Transaksi % sudah pernah dibatalkan sebelumnya', v_penjualan.no_faktur;
    END IF;

    -- 2. Update status penjualan menjadi CANCELLED
    UPDATE public.penjualan
    SET 
        status = 'CANCELLED',
        cancelled_at = now(),
        refund_amount = v_penjualan.total,
        cancel_reason = p_cancel_reason
    WHERE id = p_penjualan_id;

    -- 3. Kembalikan stok untuk setiap item dan catat mutasi stok
    FOR v_detail IN SELECT * FROM public.detail_penjualan WHERE penjualan_id = p_penjualan_id
    LOOP
        SELECT * INTO v_produk FROM public.produk WHERE id = v_detail.produk_id FOR UPDATE;

        IF FOUND THEN
            v_stok_baru := v_produk.stok + v_detail.jumlah;

            UPDATE public.produk
            SET stok = v_stok_baru
            WHERE id = v_produk.id;

            INSERT INTO public.mutasi_stok (
                produk_id,
                admin_id,
                jenis_mutasi,
                perubahan_stok,
                stok_sebelum,
                stok_sesudah,
                referensi_penjualan_id,
                keterangan
            ) VALUES (
                v_produk.id,
                v_admin_id,
                'PEMBATALAN_PENJUALAN',
                v_detail.jumlah,
                v_produk.stok,
                v_stok_baru,
                p_penjualan_id,
                'Pembatalan Faktur: ' || v_penjualan.no_faktur || COALESCE(' (' || p_cancel_reason || ')', '')
            );
        END IF;
    END LOOP;

    RETURN jsonb_build_object(
        'success', true,
        'penjualan_id', p_penjualan_id,
        'no_faktur', v_penjualan.no_faktur,
        'refund_amount', v_penjualan.total
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- --------------------------------------------------------
-- 9. ATOMIC STORED PROCEDURE: TAMBAH BARANG MASUK
-- --------------------------------------------------------
CREATE OR REPLACE FUNCTION public.tambah_barang_masuk(
    p_produk_id UUID,
    p_jumlah NUMERIC,
    p_tanggal TIMESTAMPTZ DEFAULT now(),
    p_keterangan TEXT DEFAULT NULL,
    p_auth_user_id UUID DEFAULT auth.uid()
)
RETURNS JSONB AS $$
DECLARE
    v_admin_id UUID;
    v_produk RECORD;
    v_stok_baru NUMERIC(14,3);
BEGIN
    SELECT id INTO v_admin_id FROM public.admin WHERE auth_user_id = p_auth_user_id;

    IF p_jumlah <= 0 THEN
        RAISE EXCEPTION 'Jumlah barang masuk harus lebih besar dari 0';
    END IF;

    SELECT * INTO v_produk FROM public.produk WHERE id = p_produk_id FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Produk tidak ditemukan';
    END IF;

    IF NOT v_produk.allow_decimal AND (p_jumlah != trunc(p_jumlah)) THEN
        RAISE EXCEPTION 'Satuan % tidak mendukung pecahan', v_produk.satuan;
    END IF;

    v_stok_baru := v_produk.stok + p_jumlah;

    UPDATE public.produk
    SET stok = v_stok_baru
    WHERE id = p_produk_id;

    INSERT INTO public.mutasi_stok (
        produk_id,
        admin_id,
        tanggal,
        jenis_mutasi,
        perubahan_stok,
        stok_sebelum,
        stok_sesudah,
        keterangan
    ) VALUES (
        p_produk_id,
        v_admin_id,
        COALESCE(p_tanggal, now()),
        'BARANG_MASUK',
        p_jumlah,
        v_produk.stok,
        v_stok_baru,
        p_keterangan
    );

    RETURN jsonb_build_object(
        'success', true,
        'produk_id', p_produk_id,
        'stok_sebelum', v_produk.stok,
        'stok_sesudah', v_stok_baru
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- --------------------------------------------------------
-- 10. ATOMIC STORED PROCEDURE: PENYESUAIAN STOK
-- --------------------------------------------------------
CREATE OR REPLACE FUNCTION public.sesuaikan_stok(
    p_produk_id UUID,
    p_stok_fisik NUMERIC,
    p_keterangan TEXT DEFAULT NULL,
    p_auth_user_id UUID DEFAULT auth.uid()
)
RETURNS JSONB AS $$
DECLARE
    v_admin_id UUID;
    v_produk RECORD;
    v_selisih NUMERIC(14,3);
BEGIN
    SELECT id INTO v_admin_id FROM public.admin WHERE auth_user_id = p_auth_user_id;

    IF p_stok_fisik < 0 THEN
        RAISE EXCEPTION 'Stok fisik tidak boleh bernilai negatif';
    END IF;

    SELECT * INTO v_produk FROM public.produk WHERE id = p_produk_id FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Produk tidak ditemukan';
    END IF;

    IF NOT v_produk.allow_decimal AND (p_stok_fisik != trunc(p_stok_fisik)) THEN
        RAISE EXCEPTION 'Satuan % tidak mendukung pecahan', v_produk.satuan;
    END IF;

    v_selisih := p_stok_fisik - v_produk.stok;

    UPDATE public.produk
    SET stok = p_stok_fisik
    WHERE id = p_produk_id;

    INSERT INTO public.mutasi_stok (
        produk_id,
        admin_id,
        tanggal,
        jenis_mutasi,
        perubahan_stok,
        stok_sebelum,
        stok_sesudah,
        keterangan
    ) VALUES (
        p_produk_id,
        v_admin_id,
        now(),
        'PENYESUAIAN',
        v_selisih,
        v_produk.stok,
        p_stok_fisik,
        p_keterangan
    );

    RETURN jsonb_build_object(
        'success', true,
        'produk_id', p_produk_id,
        'stok_sebelum', v_produk.stok,
        'stok_sesudah', p_stok_fisik,
        'selisih', v_selisih
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- --------------------------------------------------------
-- 11. ROW LEVEL SECURITY (RLS) POLICIES
-- --------------------------------------------------------
ALTER TABLE public.admin ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.produk ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.penjualan ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.detail_penjualan ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mutasi_stok ENABLE ROW LEVEL SECURITY;

-- Helper check if user is registered admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.admin WHERE auth_user_id = auth.uid()
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Admin policies
DROP POLICY IF EXISTS "Admin dapat membaca datanya sendiri" ON public.admin;
CREATE POLICY "Admin dapat membaca datanya sendiri"
    ON public.admin FOR SELECT
    USING (auth_user_id = auth.uid());

-- Produk policies
DROP POLICY IF EXISTS "Admin dapat mengelola produk" ON public.produk;
CREATE POLICY "Admin dapat mengelola produk"
    ON public.produk FOR ALL
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- Penjualan policies
DROP POLICY IF EXISTS "Admin dapat mengelola penjualan" ON public.penjualan;
CREATE POLICY "Admin dapat mengelola penjualan"
    ON public.penjualan FOR ALL
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- Detail penjualan policies
DROP POLICY IF EXISTS "Admin dapat mengelola detail penjualan" ON public.detail_penjualan;
CREATE POLICY "Admin dapat mengelola detail penjualan"
    ON public.detail_penjualan FOR ALL
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- Mutasi stok policies
DROP POLICY IF EXISTS "Admin dapat mengelola mutasi stok" ON public.mutasi_stok;
CREATE POLICY "Admin dapat mengelola mutasi stok"
    ON public.mutasi_stok FOR ALL
    USING (public.is_admin())
    WITH CHECK (public.is_admin());
