'use client';

import * as React from 'react';
import { ArrowLeft, TrendingUp, DollarSign } from 'lucide-react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { formatRupiah } from '@/lib/utils';

export default function LaporanPage() {
  const supabase = createClient();

  const [period, setPeriod] = React.useState<'TODAY' | 'WEEK' | 'MONTH'>('TODAY');
  const [loading, setLoading] = React.useState(true);

  // Metrics
  const [omzet, setOmzet] = React.useState(0);
  const [keuntunganKotor, setKeuntunganKotor] = React.useState(0);
  const [transaksiSelesaiCount, setTransaksiSelesaiCount] = React.useState(0);
  const [itemTerjualCount, setItemTerjualCount] = React.useState(0);

  const fetchReport = React.useCallback(async () => {
    setLoading(true);

    const now = new Date();
    const startDate = new Date();

    if (period === 'TODAY') {
      startDate.setHours(0, 0, 0, 0);
    } else if (period === 'WEEK') {
      startDate.setDate(now.getDate() - 7);
      startDate.setHours(0, 0, 0, 0);
    } else if (period === 'MONTH') {
      startDate.setDate(1);
      startDate.setHours(0, 0, 0, 0);
    }

    // Ambil hanya transaksi COMPLETED (PRD rule: transaksi batal tidak dihitung!)
    const { data: sales, error } = await supabase
      .from('penjualan')
      .select('id, total, status, tanggal_transaksi, detail_penjualan(*)')
      .eq('status', 'COMPLETED')
      .gte('tanggal_transaksi', startDate.toISOString())
      .lte('tanggal_transaksi', now.toISOString());

    if (!error && sales) {
      let totalOmzet = 0;
      let totalLaba = 0;
      let totalItems = 0;

      const salesList = sales as unknown as Array<{
        total: number;
        detail_penjualan: Array<{
          jumlah: number;
          harga_jual_saat_transaksi: number;
          harga_modal_saat_transaksi: number;
        }>;
      }>;

      salesList.forEach((s) => {
        totalOmzet += Number(s.total);
        if (s.detail_penjualan) {
          s.detail_penjualan.forEach((d) => {
            totalItems += Number(d.jumlah);
            // Keuntungan kotor = (harga_jual - harga_modal) * jumlah snapshot
            const labaPerItem = (Number(d.harga_jual_saat_transaksi) - Number(d.harga_modal_saat_transaksi)) * Number(d.jumlah);
            totalLaba += labaPerItem;
          });
        }
      });

      setOmzet(totalOmzet);
      setKeuntunganKotor(totalLaba);
      setTransaksiSelesaiCount(sales.length);
      setItemTerjualCount(totalItems);
    }

    setLoading(false);
  }, [supabase, period]);

  React.useEffect(() => {
    fetchReport();
  }, [fetchReport]);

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
        <h2 className="text-sm font-bold text-zinc-900">📊 Laporan Penjualan & Keuntungan</h2>
      </div>

      {/* Filter Periode */}
      <div className="flex items-center gap-2 mb-4 bg-zinc-100 p-1 rounded-xl">
        {[
          { label: 'Hari Ini', value: 'TODAY' },
          { label: '7 Hari Terakhir', value: 'WEEK' },
          { label: 'Bulan Ini', value: 'MONTH' },
        ].map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => setPeriod(tab.value as 'TODAY' | 'WEEK' | 'MONTH')}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              period === tab.value
                ? 'bg-white text-zinc-900 shadow-xs'
                : 'text-zinc-500 hover:text-zinc-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Metric Cards Grid */}
      <div className="space-y-3">
        {/* Card Omzet */}
        <div className="bg-white rounded-3xl p-5 border border-zinc-100 shadow-xs">
          <div className="flex items-center justify-between text-xs text-zinc-500 mb-1">
            <span className="font-semibold">Total Omzet Penjualan</span>
            <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-blue-600">
            {loading ? '...' : formatRupiah(omzet)}
          </div>
          <p className="text-[11px] text-zinc-400 mt-1">
            Dari {transaksiSelesaiCount} transaksi selesai
          </p>
        </div>

        {/* Card Keuntungan Kotor */}
        <div className="bg-white rounded-3xl p-5 border border-zinc-100 shadow-xs">
          <div className="flex items-center justify-between text-xs text-zinc-500 mb-1">
            <span className="font-semibold">Keuntungan Kotor (Estimasi)</span>
            <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-emerald-600">
            {loading ? '...' : formatRupiah(keuntunganKotor)}
          </div>
          <p className="text-[11px] text-zinc-400 mt-1">
            Dihitung dari selisih harga jual dan modal saat transaksi
          </p>
        </div>

        {/* Mini stats */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white rounded-2xl p-4 border border-zinc-100 shadow-xs">
            <span className="text-[11px] text-zinc-500 block mb-1">Transaksi Selesai</span>
            <span className="text-lg font-black text-zinc-900">
              {loading ? '...' : `${transaksiSelesaiCount} kali`}
            </span>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-zinc-100 shadow-xs">
            <span className="text-[11px] text-zinc-500 block mb-1">Barang Terjual</span>
            <span className="text-lg font-black text-zinc-900">
              {loading ? '...' : `${itemTerjualCount} item`}
            </span>
          </div>
        </div>

        {/* Disclaimer PRD */}
        <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl text-[11px] text-zinc-500 leading-relaxed">
          💡 <strong>Catatan:</strong> Laporan keuntungan ini adalah keuntungan kotor
          (tidak memperhitungkan biaya operasional atau pajak). Transaksi yang dibatalkan
          secara otomatis tidak dimasukkan dalam perhitungan.
        </div>
      </div>
    </div>
  );
}
