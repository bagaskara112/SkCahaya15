'use client';

import * as React from 'react';
import { ArrowLeft, Scale, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { createClient } from '@/lib/supabase/client';
import { formatKuantitas } from '@/lib/utils';
import type { Database } from '@/types/database';

type Produk = Database['public']['Tables']['produk']['Row'];

export default function PenyesuaianStokPage() {
  const supabase = createClient();

  const [products, setProducts] = React.useState<Produk[]>([]);
  const [selectedProdukId, setSelectedProdukId] = React.useState('');
  const [stokFisik, setStokFisik] = React.useState('');
  const [keterangan, setKeterangan] = React.useState('');
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const loadProducts = React.useCallback(async () => {
    const { data } = await supabase
      .from('produk')
      .select('*')
      .eq('is_active', true)
      .order('nama_produk', { ascending: true });

    if (data) setProducts(data);
  }, [supabase]);

  React.useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const selectedProduct = products.find((p) => p.id === selectedProdukId);
  const stokSistem = selectedProduct ? selectedProduct.stok : 0;
  const stokFisikNum = parseFloat(stokFisik) || 0;
  const selisih = selectedProduct ? stokFisikNum - stokSistem : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!selectedProdukId) {
      setFeedback({ type: 'error', message: 'Silakan pilih produk terlebih dahulu' });
      return;
    }

    if (isNaN(stokFisikNum) || stokFisikNum < 0) {
      setFeedback({ type: 'error', message: 'Stok fisik tidak boleh bernilai negatif' });
      return;
    }

    setIsSubmitting(true);

    try {
      const { error } = await supabase.rpc('sesuaikan_stok', {
        p_produk_id: selectedProdukId,
        p_stok_fisik: stokFisikNum,
        p_keterangan: keterangan.trim() || 'Penyesuaian stok fisik toko',
      });

      if (error) throw error;

      setFeedback({
        type: 'success',
        message: `Stok berhasil diperbarui menjadi ${stokFisikNum} ${selectedProduct?.satuan}!`,
      });
      setStokFisik('');
      setKeterangan('');
      loadProducts();
    } catch (err: unknown) {
      console.error('Penyesuaian error:', err);
      const msg = err instanceof Error ? err.message : 'Gagal menyesuaikan stok';
      setFeedback({ type: 'error', message: msg });
    } finally {
      setIsSubmitting(false);
    }
  };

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
        <h2 className="text-sm font-bold text-zinc-900">⚖️ Penyesuaian Stok Fisik</h2>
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
              Pilih Produk <span className="text-rose-500">*</span>
            </label>
            <select
              value={selectedProdukId}
              onChange={(e) => {
                setSelectedProdukId(e.target.value);
                setStokFisik('');
              }}
              required
              className="w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              <option value="">-- Pilih Barang --</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nama_produk} (Stok Sistem: {p.stok} {p.satuan})
                </option>
              ))}
            </select>
          </div>

          {selectedProduct && (
            <div className="p-3 bg-zinc-50 rounded-2xl border border-zinc-200/60 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-zinc-500">Stok Sistem Saat Ini:</span>
                <span className="font-bold text-zinc-800">
                  {formatKuantitas(stokSistem, selectedProduct.satuan)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Stok Fisik Diinput:</span>
                <span className="font-bold text-zinc-800">
                  {formatKuantitas(stokFisikNum, selectedProduct.satuan)}
                </span>
              </div>
              <div className="flex justify-between border-t border-zinc-200 pt-1 font-bold">
                <span>Selisih Penyesuaian:</span>
                <span className={selisih >= 0 ? 'text-emerald-600' : 'text-rose-600'}>
                  {selisih > 0 ? `+${selisih}` : selisih} {selectedProduct.satuan}
                </span>
              </div>
            </div>
          )}

          <Input
            label={`Jumlah Stok Fisik Sebenarnya (${selectedProduct ? selectedProduct.satuan : 'qty'})`}
            type="number"
            step={selectedProduct?.allow_decimal ? '0.01' : '1'}
            required
            placeholder="Masukkan hasil hitung fisik barang di toko..."
            value={stokFisik}
            onChange={(e) => setStokFisik(e.target.value)}
          />

          <Input
            label="Keterangan / Alasan Penyesuaian"
            placeholder="Contoh: Selisih opname fisik / barang rusak / tumpah"
            value={keterangan}
            onChange={(e) => setKeterangan(e.target.value)}
          />

          <Button
            type="submit"
            variant="primary"
            size="md"
            fullWidth
            disabled={!selectedProdukId || isSubmitting}
            className="font-bold text-xs gap-1.5"
          >
            <Scale className="w-4 h-4" />
            {isSubmitting ? 'Menyimpan...' : 'Perbarui Stok Fisik'}
          </Button>
        </form>
      </div>
    </div>
  );
}
