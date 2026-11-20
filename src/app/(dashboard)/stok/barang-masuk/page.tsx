'use client';

import * as React from 'react';
import { ArrowLeft, PlusCircle, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { createClient } from '@/lib/supabase/client';
import { formatKuantitas, formatTanggalIndonesia } from '@/lib/utils';
import type { Database } from '@/types/database';

type Produk = Database['public']['Tables']['produk']['Row'];
type Mutasi = Database['public']['Tables']['mutasi_stok']['Row'] & {
  produk?: { nama_produk: string; satuan: string };
};

export default function BarangMasukPage() {
  const supabase = createClient();

  const [products, setProducts] = React.useState<Produk[]>([]);
  const [recentMutasi, setRecentMutasi] = React.useState<Mutasi[]>([]);
  const [selectedProdukId, setSelectedProdukId] = React.useState('');
  const [jumlah, setJumlah] = React.useState('');
  const [tanggal, setTanggal] = React.useState(new Date().toISOString().slice(0, 10));
  const [keterangan, setKeterangan] = React.useState('');
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const loadData = React.useCallback(async () => {
    const { data: pData } = await supabase
      .from('produk')
      .select('*')
      .eq('is_active', true)
      .order('nama_produk', { ascending: true });

    if (pData) setProducts(pData);

    const { data: mData } = await supabase
      .from('mutasi_stok')
      .select('*, produk(nama_produk, satuan)')
      .eq('jenis_mutasi', 'BARANG_MASUK')
      .order('tanggal', { ascending: false })
      .limit(10);

    if (mData) setRecentMutasi(mData as Mutasi[]);
  }, [supabase]);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!selectedProdukId) {
      setFeedback({ type: 'error', message: 'Silakan pilih produk terlebih dahulu' });
      return;
    }

    const qtyNum = parseFloat(jumlah);
    if (isNaN(qtyNum) || qtyNum <= 0) {
      setFeedback({ type: 'error', message: 'Jumlah barang masuk harus lebih dari 0' });
      return;
    }

    setIsSubmitting(true);

    try {
      const { error } = await supabase.rpc('tambah_barang_masuk', {
        p_produk_id: selectedProdukId,
        p_jumlah: qtyNum,
        p_tanggal: new Date(tanggal).toISOString(),
        p_keterangan: keterangan.trim() || null,
      });

      if (error) throw error;

      setFeedback({ type: 'success', message: 'Stok barang masuk berhasil ditambahkan!' });
      setJumlah('');
      setKeterangan('');
      loadData();
    } catch (err: unknown) {
      console.error('Barang masuk error:', err);
      const msg = err instanceof Error ? err.message : 'Gagal mencatat barang masuk';
      setFeedback({ type: 'error', message: msg });
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedProduct = products.find((p) => p.id === selectedProdukId);

  return (
    <div className="flex flex-col flex-1 px-4 pt-3 pb-24">
      <div className="flex items-center justify-between py-2 mb-3">
        <Link
          href="/kasir"
          className="flex items-center gap-1.5 text-xs text-zinc-600 hover:text-zinc-900 font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          Kasir
        </Link>
        <h2 className="text-sm font-bold text-zinc-900">📥 Pencatatan Barang Masuk</h2>
      </div>

      <div className="bg-white rounded-3xl p-5 border border-zinc-100 shadow-xs mb-5">
        <form onSubmit={handleSubmit} className="space-y-4 text-left">
          {feedback && (
            <div
              className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-rose-50 text-rose-700 border border-rose-200'
              }`}
            >
              {feedback.type === 'success' && <CheckCircle2 className="w-4 h-4" />}
              <span>{feedback.message}</span>
            </div>
          )}

          <div>
            <label className="text-xs font-semibold text-zinc-700 block mb-1.5">
              Pilih Produk Sembako <span className="text-rose-500">*</span>
            </label>
            <select
              value={selectedProdukId}
              onChange={(e) => setSelectedProdukId(e.target.value)}
              required
              className="w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              <option value="">-- Pilih Barang --</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nama_produk} (Stok: {p.stok} {p.satuan})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label={`Jumlah Masuk (${selectedProduct ? selectedProduct.satuan : 'qty'})`}
              type="number"
              step={selectedProduct?.allow_decimal ? '0.01' : '1'}
              required
              placeholder="0"
              value={jumlah}
              onChange={(e) => setJumlah(e.target.value)}
            />
            <Input
              label="Tanggal Masuk"
              type="date"
              required
              value={tanggal}
              onChange={(e) => setTanggal(e.target.value)}
            />
          </div>

          <Input
            label="Keterangan (Opsional)"
            placeholder="Contoh: Kiriman distributor / tambahan belanja"
            value={keterangan}
            onChange={(e) => setKeterangan(e.target.value)}
          />

          <Button
            type="submit"
            variant="primary"
            size="md"
            fullWidth
            disabled={isSubmitting}
            className="font-bold text-xs gap-1.5"
          >
            <PlusCircle className="w-4 h-4" />
            {isSubmitting ? 'Menyimpan...' : 'Simpan Barang Masuk'}
          </Button>
        </form>
      </div>

      <div className="space-y-2">
        <h3 className="text-xs font-bold text-zinc-800">Riwayat Barang Masuk Terbaru</h3>
        <div className="space-y-2">
          {recentMutasi.length === 0 ? (
            <p className="text-xs text-zinc-400 py-4 text-center">Belum ada catatan barang masuk.</p>
          ) : (
            recentMutasi.map((m) => (
              <div
                key={m.id}
                className="p-3 bg-white rounded-2xl border border-zinc-100 flex items-center justify-between text-xs"
              >
                <div>
                  <div className="font-bold text-zinc-800">{m.produk?.nama_produk || 'Produk'}</div>
                  <div className="text-[11px] text-zinc-400">
                    {formatTanggalIndonesia(m.tanggal)}
                  </div>
                  {m.keterangan && (
                    <div className="text-[10px] text-zinc-500 italic mt-0.5">{m.keterangan}</div>
                  )}
                </div>
                <div className="text-right">
                  <span className="font-black text-emerald-600">
                    +{formatKuantitas(m.perubahan_stok, m.produk?.satuan || '')}
                  </span>
                  <div className="text-[10px] text-zinc-400">
                    Stok: {m.stok_sebelum} &rarr; {m.stok_sesudah}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
