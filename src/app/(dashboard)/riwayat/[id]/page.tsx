'use client';

import * as React from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  AlertTriangle,
  Printer,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { createClient } from '@/lib/supabase/client';
import { formatRupiah, formatKuantitas, formatTanggalIndonesia } from '@/lib/utils';
import { TOKO_INFO } from '@/lib/constants';
import type { Database } from '@/types/database';

type Penjualan = Database['public']['Tables']['penjualan']['Row'];
type Detail = Database['public']['Tables']['detail_penjualan']['Row'];

function DetailContent() {
  const params = useParams();
  const router = useRouter();
  const supabase = createClient();
  const penjualanId = params?.id as string;

  const [penjualan, setPenjualan] = React.useState<Penjualan | null>(null);
  const [details, setDetails] = React.useState<Detail[]>([]);
  const [loading, setLoading] = React.useState(true);

  // State pembatalan
  const [showCancelModal, setShowCancelModal] = React.useState(false);
  const [cancelReason, setCancelReason] = React.useState('');
  const [isCancelling, setIsCancelling] = React.useState(false);
  const [cancelError, setCancelError] = React.useState<string | null>(null);

  // Fetch data transaksi
  const fetchDetail = React.useCallback(async () => {
    if (!penjualanId) return;
    setLoading(true);

    const { data: pData, error: pErr } = await supabase
      .from('penjualan')
      .select('*')
      .eq('id', penjualanId)
      .single();

    if (!pErr && pData) {
      setPenjualan(pData);

      const { data: dData } = await supabase
        .from('detail_penjualan')
        .select('*')
        .eq('penjualan_id', penjualanId);

      if (dData) setDetails(dData);
    }
    setLoading(false);
  }, [supabase, penjualanId]);

  React.useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  // Handle pembatalan atomik
  const handleCancelTransaction = async () => {
    if (!penjualan) return;
    setIsCancelling(true);
    setCancelError(null);

    try {
      const { error } = await supabase.rpc('batalkan_transaksi', {
        p_penjualan_id: penjualan.id,
        p_cancel_reason: cancelReason.trim() || null,
      });

      if (error) throw error;

      setShowCancelModal(false);
      fetchDetail();
    } catch (err: unknown) {
      console.error('Cancel error:', err);
      const msg = err instanceof Error ? err.message : 'Gagal membatalkan transaksi';
      setCancelError(msg);
    } finally {
      setIsCancelling(false);
    }
  };

  // Cetak nota thermal sederhana via browser print dialog
  const handlePrintNota = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-xs text-zinc-400">
        Memuat detail transaksi...
      </div>
    );
  }

  if (!penjualan) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] p-4 text-center">
        <p className="text-sm text-zinc-600 mb-4">Transaksi tidak ditemukan</p>
        <Button variant="outline" size="sm" onClick={() => router.push('/riwayat')}>
          Kembali ke Riwayat
        </Button>
      </div>
    );
  }

  const isCompleted = penjualan.status === 'COMPLETED';

  return (
    <div className="flex flex-col flex-1 px-4 pt-3 pb-24">
      {/* Top Bar */}
      <div className="flex items-center justify-between py-2 mb-3">
        <button
          type="button"
          onClick={() => router.push('/riwayat')}
          className="flex items-center gap-1.5 text-xs text-zinc-600 hover:text-zinc-900 font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          Riwayat
        </button>

        <Badge variant={isCompleted ? 'success' : 'danger'}>
          {isCompleted ? '✓ Selesai' : '✕ Dibatalkan'}
        </Badge>
      </div>

      {/* Nota Container (Siap cetak thermal 58mm) */}
      <div
        id="nota-thermal"
        className="bg-white rounded-3xl p-5 border border-zinc-200/80 shadow-md space-y-4 print:border-none print:shadow-none print:p-0"
      >
        {/* Header Nota */}
        <div className="text-center pb-3 border-b border-dashed border-zinc-200 space-y-1">
          <h3 className="text-sm font-black text-zinc-900 tracking-tight">
            {TOKO_INFO.nama}
          </h3>
          <p className="text-[10px] text-zinc-500 max-w-65 mx-auto leading-tight">
            {TOKO_INFO.alamat}
          </p>
          <div className="pt-2 text-[11px] font-mono text-zinc-600 flex justify-between">
            <span>{penjualan.no_faktur}</span>
            <span>{formatTanggalIndonesia(penjualan.tanggal_transaksi)}</span>
          </div>
          <div className="text-[11px] text-zinc-600 text-left pt-1">
            Pembeli:{' '}
            <span className="font-semibold">{penjualan.nama_pembeli || 'Pelanggan Umum'}</span>
          </div>
        </div>

        {/* Item List */}
        <div className="space-y-2.5 py-1">
          {details.map((item) => (
            <div key={item.id} className="text-xs space-y-0.5">
              <div className="font-bold text-zinc-900">{item.nama_produk_saat_transaksi}</div>
              <div className="flex justify-between text-zinc-500 text-[11px]">
                <span>
                  {formatKuantitas(item.jumlah, item.satuan_saat_transaksi)} &times;{' '}
                  {formatRupiah(item.harga_jual_saat_transaksi)}
                </span>
                <span className="font-bold text-zinc-800">{formatRupiah(item.subtotal)}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Total & Pembayaran */}
        <div className="pt-3 border-t border-dashed border-zinc-200 space-y-1.5 text-xs">
          <div className="flex justify-between font-bold text-zinc-700">
            <span>Subtotal</span>
            <span>{formatRupiah(penjualan.total)}</span>
          </div>
          <div className="flex justify-between text-base font-black text-zinc-900 pt-1">
            <span>Total Belanja</span>
            <span className="text-emerald-600">{formatRupiah(penjualan.total)}</span>
          </div>
          <div className="flex justify-between text-zinc-600 pt-1">
            <span>Uang Diterima (Tunai)</span>
            <span className="font-semibold">{formatRupiah(penjualan.uang_diterima)}</span>
          </div>
          <div className="flex justify-between text-zinc-600">
            <span>Kembalian</span>
            <span className="font-semibold">{formatRupiah(penjualan.kembalian)}</span>
          </div>
        </div>

        {/* Jika transaksi batal */}
        {!isCompleted && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs space-y-1 text-rose-800">
            <div className="font-bold flex items-center gap-1 text-rose-700">
              <AlertTriangle className="w-4 h-4" />
              Transaksi Dibatalkan
            </div>
            <div>Refund Tunai: {formatRupiah(penjualan.refund_amount || penjualan.total)}</div>
            {penjualan.cancel_reason && <div>Alasan: {penjualan.cancel_reason}</div>}
            <div className="text-[10px] text-rose-600">
              Waktu: {penjualan.cancelled_at ? formatTanggalIndonesia(penjualan.cancelled_at) : '-'}
            </div>
          </div>
        )}

        {/* Footer Nota */}
        <div className="text-center pt-3 border-t border-dashed border-zinc-200 space-y-0.5 text-[10px] text-zinc-400">
          <p>Terima kasih atas kunjungan Anda!</p>
          <p>Barang yang sudah dibeli tidak dapat ditukar</p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="mt-4 space-y-2 print:hidden">
        <Button
          variant="primary"
          size="md"
          fullWidth
          onClick={handlePrintNota}
          className="gap-2 text-xs"
        >
          <Printer className="w-4 h-4" />
          Cetak / Unduh Nota (58mm)
        </Button>

        {isCompleted && (
          <Button
            variant="danger"
            size="md"
            fullWidth
            onClick={() => {
              setCancelReason('');
              setCancelError(null);
              setShowCancelModal(true);
            }}
            className="text-xs"
          >
            Batalkan Transaksi Ini
          </Button>
        )}
      </div>

      {/* Modal Konfirmasi Pembatalan Transaksi */}
      <Modal
        isOpen={showCancelModal}
        onClose={() => !isCancelling && setShowCancelModal(false)}
        title="Konfirmasi Pembatalan Transaksi"
      >
        <div className="space-y-4 text-left">
          <div className="p-3 bg-rose-50 rounded-xl border border-rose-200 text-xs text-rose-800 space-y-1">
            <p className="font-bold">Perhatian Pembatalan:</p>
            <p>&bull; Status transaksi akan diubah menjadi Dibatalkan.</p>
            <p>&bull; Stok barang akan dikembalikan ke persediaan toko secara otomatis.</p>
            <p>
              &bull; Uang pelanggan yang wajib dikembalikan adalah senilai total belanja:{' '}
              <span className="font-bold text-rose-900">{formatRupiah(penjualan.total)}</span>.
            </p>
          </div>

          <Input
            label="Alasan Pembatalan (Opsional)"
            placeholder="Contoh: Pelanggan salah beli / uang kurang"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
          />

          {cancelError && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 text-xs text-rose-700 rounded-xl">
              {cancelError}
            </div>
          )}

          <div className="flex gap-2 pt-2">
            <Button
              variant="outline"
              fullWidth
              disabled={isCancelling}
              onClick={() => setShowCancelModal(false)}
            >
              Batal
            </Button>
            <Button
              variant="danger"
              fullWidth
              disabled={isCancelling}
              onClick={handleCancelTransaction}
              className="font-bold"
            >
              {isCancelling ? 'Memproses...' : 'Ya, Batalkan'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default function DetailTransaksiPage() {
  return (
    <React.Suspense fallback={<div className="p-4 text-center text-xs text-zinc-400">Memuat detail transaksi...</div>}>
      <DetailContent />
    </React.Suspense>
  );
}
