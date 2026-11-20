'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  ScanBarcode,
  ShoppingCart,
  Plus,
  Minus,
  X,
  Search,
  CheckCircle2,
  Receipt,
  AlertCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { BarcodeScannerModal } from '@/components/kasir/barcode-scanner-modal';
import { useCart } from '@/hooks/use-cart';
import { createClient } from '@/lib/supabase/client';
import { formatRupiah, formatKuantitas } from '@/lib/utils';
import type { Database } from '@/types/database';

type Produk = Database['public']['Tables']['produk']['Row'];

export default function KasirPage() {
  const router = useRouter();
  const supabase = createClient();
  const { items, addItem, updateQty, removeItem, clearCart, totalItem, subtotal } = useCart();

  // State produk & pencarian
  const [products, setProducts] = React.useState<Produk[]>([]);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [showSearchModal, setShowSearchModal] = React.useState(false);
  const [showScanner, setShowScanner] = React.useState(false);
  const [scanToast, setScanToast] = React.useState<string | null>(null);

  // State checkout & pembayaran
  const [showCheckoutModal, setShowCheckoutModal] = React.useState(false);
  const [namaPembeli, setNamaPembeli] = React.useState('');
  const [uangDiterima, setUangDiterima] = React.useState<string>('');
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [checkoutError, setCheckoutError] = React.useState<string | null>(null);

  // State hasil transaksi sukses
  const [lastTransaction, setLastTransaction] = React.useState<{
    penjualan_id: string;
    no_faktur: string;
    total: number;
    uang_diterima: number;
    kembalian: number;
    nama_pembeli: string | null;
  } | null>(null);
  const [showSuccessModal, setShowSuccessModal] = React.useState(false);

  // Fetch data produk
  const fetchProducts = React.useCallback(async () => {
    const { data, error } = await supabase
      .from('produk')
      .select('*')
      .eq('is_active', true)
      .order('nama_produk', { ascending: true });

    if (!error && data) {
      setProducts(data);
    }
  }, [supabase]);

  React.useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  // Handle scan barcode
  const handleBarcodeScanned = (code: string) => {
    const cleanCode = code.trim();
    // Cari kecocokan tepat atau kecocokan tanpa leading zero
    const found = products.find(
      (p) =>
        p.barcode.toLowerCase() === cleanCode.toLowerCase() ||
        p.barcode.replace(/^0+/, '') === cleanCode.replace(/^0+/, '')
    );

    if (found) {
      const res = addItem(found, 1);
      if (!res.success) {
        alert(res.message);
      } else {
        setScanToast(`✓ ${found.nama_produk} ditambahkan`);
        setTimeout(() => setScanToast(null), 2500);
      }
    } else {
      alert(`Produk dengan barcode "${cleanCode}" belum terdaftar di toko.`);
      setShowSearchModal(true);
      setSearchQuery(cleanCode);
    }
  };

  // Filter pencarian produk
  const filteredProducts = products.filter(
    (p) =>
      p.nama_produk.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.barcode.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Perhitungan kembalian
  const nominalUang = parseFloat(uangDiterima) || 0;
  const kembalian = nominalUang - subtotal;
  const isUangCukup = nominalUang >= subtotal && subtotal > 0;

  // Set quick cash amount
  const setQuickCash = (amount: number) => {
    setUangDiterima(amount.toString());
  };

  // Submit Transaksi (Atomic RPC)
  const handleConfirmPayment = async () => {
    if (!isUangCukup) return;

    setIsSubmitting(true);
    setCheckoutError(null);

    try {
      const checkoutPayload = {
        p_nama_pembeli: namaPembeli.trim() || null,
        p_uang_diterima: nominalUang,
        p_items: items.map((i) => ({
          produk_id: i.id,
          jumlah: i.qty,
        })),
      };

      // Panggil atomic stored procedure checkout_transaksi
      const { data, error } = await supabase.rpc('checkout_transaksi', checkoutPayload);

      if (error) {
        throw new Error(error.message);
      }

      if (data && (data as { success: boolean }).success) {
        const result = data as {
          penjualan_id: string;
          no_faktur: string;
          total: number;
          uang_diterima: number;
          kembalian: number;
          nama_pembeli: string | null;
        };

        setLastTransaction(result);
        clearCart();
        setShowCheckoutModal(false);
        setShowSuccessModal(true);
        // Refresh product list for updated stock
        fetchProducts();
      }
    } catch (err: unknown) {
      console.error('Checkout error:', err);
      const msg = err instanceof Error ? err.message : 'Gagal memproses transaksi';
      setCheckoutError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col flex-1 px-4 pt-3 relative">
      {/* Toast Scan Berhasil */}
      {scanToast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-emerald-600 text-white text-xs font-bold px-4 py-2 rounded-full shadow-xl shadow-emerald-600/30 flex items-center gap-1.5 animate-bounce">
          <CheckCircle2 className="w-4 h-4" />
          <span>{scanToast}</span>
        </div>
      )}

      {/* Header Sapaan Kasir */}
      <div className="flex items-center justify-between py-2 mb-3">
        <div>
          <h2 className="text-base font-bold text-zinc-900 flex items-center gap-1.5">
            Halo, Kasir Cahaya 15 <span className="animate-wave">👋</span>
          </h2>
          <p className="text-xs text-zinc-500">Siap melayani pelanggan</p>
        </div>
        <div className="w-8 h-8 rounded-full bg-blue-600 text-white font-bold text-xs flex items-center justify-center shadow-xs">
          {totalItem}
        </div>
      </div>

      {/* Tombol SCAN BARCODE Utama */}
      <button
        type="button"
        onClick={() => setShowScanner(true)}
        className="w-full bg-blue-600 hover:bg-blue-700 text-white p-4 rounded-2xl flex items-center justify-between shadow-md shadow-blue-200 transition-all active:scale-[0.99] mb-4 select-none"
      >
        <div className="text-left">
          <div className="text-sm font-black tracking-wide">SCAN BARCODE</div>
          <div className="text-[11px] text-blue-100 font-medium">
            Ketuk untuk scan barang
          </div>
        </div>
        <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
          <ScanBarcode className="w-6 h-6 text-white" />
        </div>
      </button>

      {/* Header Keranjang & Kosongkan */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <ShoppingCart className="w-4 h-4 text-zinc-600" />
          <span className="text-xs font-bold text-zinc-800">
            Keranjang ({items.length} item)
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowSearchModal(true)}
            className="text-xs text-blue-600 font-semibold hover:underline flex items-center gap-1"
          >
            <Search className="w-3.5 h-3.5" />
            Cari Manual
          </button>
          {items.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="text-xs text-rose-500 font-medium hover:underline ml-2"
            >
              Kosongkan
            </button>
          )}
        </div>
      </div>

      {/* Konten Keranjang */}
      <div className="flex-1 overflow-y-auto mb-20 space-y-2.5">
        {items.length === 0 ? (
          /* Empty State Keranjang (Mockup 2) */
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
            <div className="w-16 h-16 rounded-full bg-zinc-100 flex items-center justify-center text-zinc-400 mb-3">
              <ShoppingCart className="w-8 h-8" />
            </div>
            <h3 className="text-sm font-bold text-zinc-700 mb-1">
              Keranjang Masih Kosong
            </h3>
            <p className="text-xs text-zinc-400 max-w-55 mb-4">
              Scan barcode produk dengan kamera atau cari produk secara manual
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowSearchModal(true)}
              className="text-xs gap-1.5"
            >
              <Search className="w-3.5 h-3.5" />
              Pilih dari Daftar Produk
            </Button>
          </div>
        ) : (
          /* List Item Keranjang (Mockup 4) */
          items.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl p-3.5 border border-zinc-100 shadow-xs flex flex-col gap-2"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="text-sm font-bold text-zinc-900 leading-snug">
                    {item.nama}
                  </h4>
                  <p className="text-xs text-zinc-400">
                    {formatRupiah(item.hargaJual)} / {item.satuan}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => removeItem(item.id)}
                  className="p-1 text-zinc-400 hover:text-rose-500 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center justify-between pt-1">
                {/* Qty Counter */}
                <div className="flex items-center gap-2 bg-zinc-50 border border-zinc-200 rounded-xl px-2 py-1">
                  <button
                    type="button"
                    onClick={() => updateQty(item.id, item.qty - (item.allowDecimal ? 0.5 : 1))}
                    className="p-1 rounded text-zinc-600 hover:bg-zinc-200 transition-colors"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>

                  <input
                    type="number"
                    step={item.allowDecimal ? '0.1' : '1'}
                    min={item.allowDecimal ? '0.1' : '1'}
                    max={item.stokTersedia}
                    value={item.qty}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      if (!isNaN(val)) updateQty(item.id, val);
                    }}
                    className="w-12 text-center text-xs font-bold bg-transparent text-zinc-900 focus:outline-none"
                  />

                  <button
                    type="button"
                    onClick={() => updateQty(item.id, item.qty + (item.allowDecimal ? 0.5 : 1))}
                    className="p-1 rounded text-zinc-600 hover:bg-zinc-200 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Subtotal Item */}
                <div className="text-right">
                  <div className="text-sm font-black text-blue-600">
                    {formatRupiah(item.hargaJual * item.qty)}
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Sticky Bottom Checkout Bar (Mockup 4) */}
      {items.length > 0 && (
        <div className="fixed bottom-16 left-0 right-0 z-30 bg-white/95 backdrop-blur-xs border-t border-zinc-200 p-3 shadow-lg">
          <div className="max-w-md mx-auto space-y-2">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-medium text-zinc-500">TOTAL SEMENTARA</span>
              <span className="text-base font-black text-emerald-600">
                {formatRupiah(subtotal)}
              </span>
            </div>

            <Button
              variant="success"
              size="lg"
              fullWidth
              onClick={() => {
                setUangDiterima('');
                setCheckoutError(null);
                setShowCheckoutModal(true);
              }}
              className="font-bold text-sm"
            >
              Bayar / Checkout &rarr;
            </Button>
          </div>
        </div>
      )}

      {/* Modal Scanner Barcode Kamera */}
      <BarcodeScannerModal
        isOpen={showScanner}
        onClose={() => setShowScanner(false)}
        onScanSuccess={handleBarcodeScanned}
      />

      {/* Modal Pencarian Manual Produk */}
      <Modal
        isOpen={showSearchModal}
        onClose={() => setShowSearchModal(false)}
        title="Pencarian Produk Manual"
        maxWidth="md"
      >
        <div className="space-y-3">
          <Input
            placeholder="Cari nama barang atau nomor barcode..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            leftIcon={<Search className="w-4 h-4" />}
            autoFocus
          />

          <div className="max-h-72 overflow-y-auto space-y-2">
            {filteredProducts.length === 0 ? (
              <p className="text-center py-6 text-xs text-zinc-400">
                Tidak ada produk yang cocok dengan pencarian.
              </p>
            ) : (
              filteredProducts.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between p-3 rounded-xl border border-zinc-100 hover:border-blue-200 hover:bg-blue-50/40 transition-colors"
                >
                  <div>
                    <h5 className="text-xs font-bold text-zinc-800">{p.nama_produk}</h5>
                    <p className="text-[11px] text-zinc-500">
                      {formatRupiah(p.harga_jual)} &bull; Stok: {formatKuantitas(p.stok, p.satuan)}
                    </p>
                    <span className="text-[10px] text-zinc-400 font-mono">{p.barcode}</span>
                  </div>

                  <Button
                    size="sm"
                    variant="primary"
                    disabled={p.stok <= 0}
                    onClick={() => {
                      const res = addItem(p, 1);
                      if (res.success) {
                        setShowSearchModal(false);
                      } else {
                        alert(res.message);
                      }
                    }}
                    className="text-xs"
                  >
                    {p.stok <= 0 ? 'Habis' : '+ Tambah'}
                  </Button>
                </div>
              ))
            )}
          </div>
        </div>
      </Modal>

      {/* Modal Konfirmasi Pembayaran (Mockup 5 + Fitur Lengkap) */}
      <Modal
        isOpen={showCheckoutModal}
        onClose={() => !isSubmitting && setShowCheckoutModal(false)}
        title="🔒 Konfirmasi Pembayaran"
      >
        <div className="space-y-4 text-left">
          {/* Summary Order */}
          <div className="p-3 bg-zinc-50 rounded-2xl border border-zinc-200/60 space-y-2">
            <div className="flex justify-between text-xs text-zinc-600">
              <span>Jumlah Item</span>
              <span className="font-semibold">{totalItem} item</span>
            </div>
            <div className="flex justify-between text-xs text-zinc-600">
              <span>Subtotal</span>
              <span className="font-semibold">{formatRupiah(subtotal)}</span>
            </div>
            <div className="border-t border-zinc-200 pt-1.5 flex justify-between text-sm font-black text-zinc-900">
              <span>Grand Total</span>
              <span className="text-emerald-600 text-base">{formatRupiah(subtotal)}</span>
            </div>
          </div>

          {/* Form Input Checkout */}
          <div className="space-y-3">
            <Input
              label="Nama Pembeli (Opsional)"
              placeholder="Contoh: Bu Rini / Mas Budi"
              value={namaPembeli}
              onChange={(e) => setNamaPembeli(e.target.value)}
            />

            <div>
              <Input
                label="Uang Diterima (Rp)"
                type="number"
                required
                placeholder="Masukkan nominal uang tunai..."
                value={uangDiterima}
                onChange={(e) => setUangDiterima(e.target.value)}
              />

              {/* Quick Cash Buttons */}
              <div className="flex flex-wrap gap-1.5 mt-2">
                <button
                  type="button"
                  onClick={() => setQuickCash(subtotal)}
                  className="px-2.5 py-1 text-xs bg-zinc-100 hover:bg-zinc-200 rounded-lg font-medium text-zinc-700"
                >
                  Uang Pas
                </button>
                {[20000, 50000, 100000].map((nominal) => (
                  <button
                    key={nominal}
                    type="button"
                    onClick={() => setQuickCash(nominal)}
                    className="px-2.5 py-1 text-xs bg-zinc-100 hover:bg-zinc-200 rounded-lg font-medium text-zinc-700"
                  >
                    {formatRupiah(nominal)}
                  </button>
                ))}
              </div>
            </div>

            {/* Kembalian / Status Pembayaran */}
            <div className="p-3 rounded-xl border bg-slate-50">
              {nominalUang > 0 ? (
                isUangCukup ? (
                  <div className="flex justify-between items-center text-sm font-bold text-zinc-800">
                    <span>Kembalian:</span>
                    <span className="text-emerald-600 text-base">
                      {formatRupiah(kembalian)}
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-600">
                    <AlertCircle className="w-4 h-4" />
                    <span>Uang kurang {formatRupiah(subtotal - nominalUang)}</span>
                  </div>
                )
              ) : (
                <span className="text-xs text-zinc-400">
                  Masukkan nominal uang yang diterima dari pelanggan
                </span>
              )}
            </div>
          </div>

          {checkoutError && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {checkoutError}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center gap-2 pt-2">
            <Button
              variant="outline"
              fullWidth
              disabled={isSubmitting}
              onClick={() => setShowCheckoutModal(false)}
            >
              Batal
            </Button>
            <Button
              variant="success"
              fullWidth
              disabled={!isUangCukup || isSubmitting}
              onClick={handleConfirmPayment}
              className="font-bold"
            >
              {isSubmitting ? 'Menyimpan...' : '✓ KONFIRMASI'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal Sukses Transaksi (Mockup 6) */}
      <Modal
        isOpen={showSuccessModal}
        onClose={() => setShowSuccessModal(false)}
      >
        <div className="flex flex-col items-center text-center p-2 space-y-4">
          <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <div>
            <h3 className="text-base font-black text-zinc-900">
              Transaksi Berhasil!
            </h3>
            <p className="text-xs text-zinc-500 font-mono mt-0.5">
              No: {lastTransaction?.no_faktur}
            </p>
          </div>

          <div className="w-full bg-zinc-50 rounded-2xl p-3 border border-zinc-100 text-left space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-zinc-500">Total:</span>
              <span className="font-bold text-zinc-900">{formatRupiah(lastTransaction?.total)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Pembeli:</span>
              <span className="font-semibold text-zinc-800">
                {lastTransaction?.nama_pembeli || 'Pelanggan Umum'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Uang Diterima:</span>
              <span className="font-semibold text-zinc-800">
                {formatRupiah(lastTransaction?.uang_diterima)}
              </span>
            </div>
            <div className="flex justify-between border-t border-zinc-200 pt-1 text-sm font-bold">
              <span className="text-emerald-700">Kembalian:</span>
              <span className="text-emerald-700">{formatRupiah(lastTransaction?.kembalian)}</span>
            </div>
          </div>

          <div className="w-full space-y-2">
            <Button
              variant="outline"
              size="md"
              fullWidth
              onClick={() => {
                setShowSuccessModal(false);
                if (lastTransaction?.penjualan_id) {
                  router.push(`/riwayat/${lastTransaction.penjualan_id}`);
                }
              }}
              className="gap-2 text-xs"
            >
              <Receipt className="w-4 h-4 text-blue-600" />
              Lihat / Cetak Nota
            </Button>

            <Button
              variant="primary"
              size="md"
              fullWidth
              onClick={() => setShowSuccessModal(false)}
              className="font-bold text-xs"
            >
              OK (Transaksi Baru)
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
