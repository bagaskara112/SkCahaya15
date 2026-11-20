'use client';

import * as React from 'react';
import {
  Package,
  Plus,
  Search,
  ScanBarcode,
  Edit2,
  Trash2,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Badge } from '@/components/ui/badge';
import { BarcodeGenerator } from '@/components/produk/barcode-generator';
import { BarcodeScannerModal } from '@/components/kasir/barcode-scanner-modal';
import { createClient } from '@/lib/supabase/client';
import {
  formatRupiah,
  formatKuantitas,
  generateInternalBarcode,
  checkAllowDecimal,
} from '@/lib/utils';
import { SATUAN_OPTIONS } from '@/lib/constants';
import type { Database } from '@/types/database';

type Produk = Database['public']['Tables']['produk']['Row'];

export default function ProdukPage() {
  const supabase = createClient();

  const [products, setProducts] = React.useState<Produk[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [searchQuery, setSearchQuery] = React.useState('');

  // State Form Sheet
  const [isSheetOpen, setIsSheetOpen] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [showScanner, setShowScanner] = React.useState(false);

  // Form Fields
  const [barcode, setBarcode] = React.useState('');
  const [barcodeType, setBarcodeType] = React.useState<'FACTORY' | 'INTERNAL'>('FACTORY');
  const [namaProduk, setNamaProduk] = React.useState('');
  const [hargaModal, setHargaModal] = React.useState('');
  const [hargaJual, setHargaJual] = React.useState('');
  const [satuan, setSatuan] = React.useState('pcs');
  const [stok, setStok] = React.useState('');
  const [stokMinimum, setStokMinimum] = React.useState('5');
  const [isActive, setIsActive] = React.useState(true);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);

  // Load products
  const fetchProducts = React.useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('produk')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setProducts(data);
    }
    setLoading(false);
  }, [supabase]);

  React.useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  // Open Form for Create
  const handleOpenCreate = () => {
    setEditingId(null);
    setBarcode('');
    setBarcodeType('FACTORY');
    setNamaProduk('');
    setHargaModal('');
    setHargaJual('');
    setSatuan('pcs');
    setStok('10');
    setStokMinimum('3');
    setIsActive(true);
    setFormError(null);
    setIsSheetOpen(true);
  };

  // Open Form for Edit
  const handleOpenEdit = (p: Produk) => {
    setEditingId(p.id);
    setBarcode(p.barcode);
    setBarcodeType(p.barcode_type);
    setNamaProduk(p.nama_produk);
    setHargaModal(p.harga_modal.toString());
    setHargaJual(p.harga_jual.toString());
    setSatuan(p.satuan);
    setStok(p.stok.toString());
    setStokMinimum(p.stok_minimum.toString());
    setIsActive(p.is_active);
    setFormError(null);
    setIsSheetOpen(true);
  };

  // Generate Internal Barcode
  const handleGenerateInternal = () => {
    const code = generateInternalBarcode();
    setBarcode(code);
    setBarcodeType('INTERNAL');
  };

  // Save Product (Insert / Update)
  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!barcode.trim()) {
      setFormError('ID Barcode wajib diisi atau buat otomatis');
      return;
    }
    if (!namaProduk.trim()) {
      setFormError('Nama barang wajib diisi');
      return;
    }

    const modalNum = parseFloat(hargaModal);
    const jualNum = parseFloat(hargaJual);
    const stokNum = parseFloat(stok);
    const minNum = parseFloat(stokMinimum);

    if (isNaN(modalNum) || modalNum < 0) {
      setFormError('Harga modal harus angka valid >= 0');
      return;
    }
    if (isNaN(jualNum) || jualNum < 0) {
      setFormError('Harga jual harus angka valid >= 0');
      return;
    }
    if (isNaN(stokNum) || stokNum < 0) {
      setFormError('Stok harus angka valid >= 0');
      return;
    }
    if (isNaN(minNum) || minNum < 0) {
      setFormError('Stok minimum harus angka valid >= 0');
      return;
    }

    const allowDec = checkAllowDecimal(satuan);
    if (!allowDec && (stokNum % 1 !== 0 || minNum % 1 !== 0)) {
      setFormError(`Satuan "${satuan}" tidak mengizinkan angka pecahan`);
      return;
    }

    setIsSaving(true);

    try {
      if (editingId) {
        // Update
        const { error } = await supabase
          .from('produk')
          .update({
            barcode: barcode.trim(),
            barcode_type: barcodeType,
            nama_produk: namaProduk.trim(),
            harga_modal: modalNum,
            harga_jual: jualNum,
            satuan,
            allow_decimal: allowDec,
            stok: stokNum,
            stok_minimum: minNum,
            is_active: isActive,
          })
          .eq('id', editingId);

        if (error) throw error;
      } else {
        // Check duplicate barcode
        const { data: existing } = await supabase
          .from('produk')
          .select('id')
          .eq('barcode', barcode.trim())
          .maybeSingle();

        if (existing) {
          throw new Error(`Barcode "${barcode}" sudah terdaftar pada produk lain`);
        }

        // Insert
        const { error } = await supabase.from('produk').insert({
          barcode: barcode.trim(),
          barcode_type: barcodeType,
          nama_produk: namaProduk.trim(),
          harga_modal: modalNum,
          harga_jual: jualNum,
          satuan,
          allow_decimal: allowDec,
          stok: stokNum,
          stok_minimum: minNum,
          is_active: true,
        });

        if (error) throw error;
      }

      setIsSheetOpen(false);
      fetchProducts();
    } catch (err: unknown) {
      console.error('Save product error:', err);
      const msg = err instanceof Error ? err.message : 'Gagal menyimpan produk';
      setFormError(msg);
    } finally {
      setIsSaving(false);
    }
  };

  // Toggle active / deactivate
  const handleToggleActive = async (p: Produk) => {
    const confirmText = p.is_active
      ? `Nonaktifkan produk "${p.nama_produk}"? Produk tidak akan muncul di kasir.`
      : `Aktifkan kembali produk "${p.nama_produk}"?`;

    if (!confirm(confirmText)) return;

    const { error } = await supabase
      .from('produk')
      .update({ is_active: !p.is_active })
      .eq('id', p.id);

    if (!error) {
      fetchProducts();
    } else {
      alert('Gagal memperbarui status produk');
    }
  };

  // Filtered products list
  const filteredProducts = products.filter(
    (p) =>
      p.nama_produk.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.barcode.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex flex-col flex-1 px-4 pt-3">
      {/* Header Bar */}
      <div className="flex items-center justify-between py-2 mb-3">
        <div>
          <h2 className="text-base font-bold text-zinc-900">Daftar Produk</h2>
          <p className="text-xs text-zinc-500">Kelola master harga & stok barang</p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={handleOpenCreate}
          className="gap-1.5 text-xs shadow-md shadow-blue-200"
        >
          <Plus className="w-4 h-4" />
          Tambah Produk
        </Button>
      </div>

      {/* Search Input Bar (Mockup 3) */}
      <div className="mb-4">
        <Input
          placeholder="Cari nama, barcode..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          leftIcon={<Search className="w-4 h-4" />}
        />
      </div>

      {/* Product List */}
      <div className="flex-1 overflow-y-auto space-y-2.5 pb-20">
        {loading ? (
          <div className="text-center py-12 text-xs text-zinc-400">
            Memuat daftar produk...
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="text-center py-16 px-4">
            <Package className="w-12 h-12 text-zinc-300 mx-auto mb-2" />
            <h4 className="text-sm font-bold text-zinc-700">Belum Ada Produk</h4>
            <p className="text-xs text-zinc-400 mt-1 max-w-xs mx-auto">
              {searchQuery
                ? 'Tidak ditemukan produk yang cocok dengan pencarian'
                : 'Mulai dengan menambahkan produk sembako pertama Anda'}
            </p>
          </div>
        ) : (
          filteredProducts.map((p) => {
            const isLowStock = p.stok <= p.stok_minimum;
            return (
              <div
                key={p.id}
                className={`bg-white rounded-2xl p-3.5 border transition-all shadow-xs flex items-center justify-between gap-3 ${
                  !p.is_active
                    ? 'opacity-60 bg-zinc-50 border-zinc-200'
                    : isLowStock
                    ? 'border-amber-300 bg-amber-50/20'
                    : 'border-zinc-100 hover:border-blue-100'
                }`}
              >
                {/* Product Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h4 className="text-sm font-bold text-zinc-900 truncate">
                      {p.nama_produk}
                    </h4>
                    {!p.is_active && (
                      <Badge variant="default" className="text-[10px]">
                        Nonaktif
                      </Badge>
                    )}
                    {p.is_active && isLowStock && (
                      <Badge variant="warning" className="text-[10px] gap-1">
                        <AlertTriangle className="w-2.5 h-2.5" />
                        Stok Menipis
                      </Badge>
                    )}
                  </div>

                  <p className="text-xs text-zinc-400 font-mono mt-0.5">
                    {p.barcode} &bull; <span className="capitalize">{p.satuan}</span>
                  </p>

                  <div className="flex items-center gap-3 mt-1.5">
                    <span className="text-sm font-black text-blue-600">
                      {formatRupiah(p.harga_jual)}
                    </span>
                    <span className="text-xs text-zinc-500 font-medium">
                      Stok: {formatKuantitas(p.stok, p.satuan)}
                    </span>
                  </div>
                </div>

                {/* Edit & Action buttons */}
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(p)}
                    className="p-2 text-zinc-500 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-colors"
                    title="Ubah Produk"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleActive(p)}
                    className="p-2 text-zinc-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                    title={p.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Bottom Sheet Form Tambah / Edit Produk (Mockup 9) */}
      <BottomSheet
        isOpen={isSheetOpen}
        onClose={() => !isSaving && setIsSheetOpen(false)}
        title={editingId ? 'Edit Data Produk' : '+ Tambah Produk Baru'}
      >
        <form onSubmit={handleSaveProduct} className="space-y-4 text-left">
          {formError && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl">
              {formError}
            </div>
          )}

          {/* Barcode Section */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-zinc-700">
                ID Barcode <span className="text-rose-500">*</span>
              </label>
              <button
                type="button"
                onClick={handleGenerateInternal}
                className="text-xs text-blue-600 hover:underline flex items-center gap-1 font-medium"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                Buat Barcode Otomatis
              </button>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                required
                placeholder="Scan atau input manual..."
                value={barcode}
                onChange={(e) => {
                  setBarcode(e.target.value);
                  setBarcodeType('FACTORY');
                }}
                className="flex-1 rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm font-mono text-zinc-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
              <Button
                type="button"
                variant="primary"
                onClick={() => setShowScanner(true)}
                className="px-3"
                title="Pindai dengan kamera"
              >
                <ScanBarcode className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Jika barcode internal dibuat, tampilkan preview barcode & tombol download gambar */}
          {barcode && barcodeType === 'INTERNAL' && (
            <div className="pt-1">
              <BarcodeGenerator value={barcode} />
            </div>
          )}

          {/* Nama Barang */}
          <Input
            label="Nama Barang"
            required
            placeholder="Contoh: Aqua Galon 19L / Beras Ramos"
            value={namaProduk}
            onChange={(e) => setNamaProduk(e.target.value)}
          />

          {/* Harga Modal & Harga Jual (Mockup 9: label diubah sesuai keputusan PRD) */}
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Harga Modal (Rp)"
              type="number"
              required
              placeholder="0"
              value={hargaModal}
              onChange={(e) => setHargaModal(e.target.value)}
            />
            <Input
              label="Harga Jual (Rp)"
              type="number"
              required
              placeholder="0"
              value={hargaJual}
              onChange={(e) => setHargaJual(e.target.value)}
            />
          </div>

          {/* Pilihan Satuan (Pills Selector - diperluas sesuai keputusan) */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-700">
              Satuan <span className="text-rose-500">*</span>
            </label>
            <div className="flex flex-wrap gap-1.5">
              {SATUAN_OPTIONS.map((opt) => {
                const isSelected = satuan === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setSatuan(opt.value)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                      isSelected
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-zinc-400">
              {checkAllowDecimal(satuan)
                ? '✅ Satuan ini mendukung jumlah pecahan/desimal (misal 0.5 kg)'
                : 'ℹ️ Satuan ini hanya menerima bilangan bulat (utuh)'}
            </p>
          </div>

          {/* Stok & Stok Minimum */}
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Stok Saat Ini"
              type="number"
              step={checkAllowDecimal(satuan) ? '0.01' : '1'}
              required
              placeholder="0"
              value={stok}
              onChange={(e) => setStok(e.target.value)}
            />
            <Input
              label="Stok Minimum (Peringatan)"
              type="number"
              step={checkAllowDecimal(satuan) ? '0.01' : '1'}
              required
              placeholder="0"
              value={stokMinimum}
              onChange={(e) => setStokMinimum(e.target.value)}
            />
          </div>

          {/* Toggle Aktif jika Edit */}
          {editingId && (
            <div className="flex items-center justify-between p-3 bg-zinc-50 rounded-xl">
              <span className="text-xs font-medium text-zinc-700">Status Produk</span>
              <button
                type="button"
                onClick={() => setIsActive(!isActive)}
                className={`px-3 py-1 rounded-full text-xs font-bold ${
                  isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-zinc-200 text-zinc-600'
                }`}
              >
                {isActive ? 'Aktif' : 'Nonaktif'}
              </button>
            </div>
          )}

          {/* Submit Button */}
          <div className="pt-3">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              disabled={isSaving}
              className="font-bold text-sm"
            >
              {isSaving ? 'Menyimpan...' : 'Simpan Produk'}
            </Button>
          </div>
        </form>
      </BottomSheet>

      {/* Modal Scanner Barcode */}
      <BarcodeScannerModal
        isOpen={showScanner}
        onClose={() => setShowScanner(false)}
        onScanSuccess={(code) => {
          setBarcode(code.trim());
          setBarcodeType('FACTORY');
        }}
      />
    </div>
  );
}
