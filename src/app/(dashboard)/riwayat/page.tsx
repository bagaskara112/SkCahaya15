'use client';

import * as React from 'react';
import Link from 'next/link';
import { ClipboardList, ChevronRight, CheckCircle2, XCircle } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { formatRupiah, formatTanggalIndonesia } from '@/lib/utils';
import type { Database } from '@/types/database';

type Penjualan = Database['public']['Tables']['penjualan']['Row'] & {
  itemCount?: number;
};

export default function RiwayatPage() {
  const supabase = createClient();
  const [transactions, setTransactions] = React.useState<Penjualan[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [filterStatus, setFilterStatus] = React.useState<'ALL' | 'COMPLETED' | 'CANCELLED'>('ALL');

  const fetchTransactions = React.useCallback(async () => {
    setLoading(true);

    let query = supabase
      .from('penjualan')
      .select('*, detail_penjualan(count)')
      .order('tanggal_transaksi', { ascending: false });

    if (filterStatus !== 'ALL') {
      query = query.eq('status', filterStatus);
    }

    const { data, error } = await query;

    if (!error && data) {
      const formatted = (data as unknown[]).map((item) => {
        const row = item as Penjualan & { detail_penjualan?: { count: number }[] };
        const count = row.detail_penjualan?.[0]?.count || 0;
        return {
          ...row,
          itemCount: count,
        };
      });
      setTransactions(formatted);
    }
    setLoading(false);
  }, [supabase, filterStatus]);

  React.useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  return (
    <div className="flex flex-col flex-1 px-4 pt-3">
      {/* Header Bar */}
      <div className="flex items-center justify-between py-2 mb-2">
        <div>
          <h2 className="text-base font-bold text-zinc-900 flex items-center gap-1.5">
            <ClipboardList className="w-5 h-5 text-blue-600" />
            Riwayat Transaksi
          </h2>
          <p className="text-xs text-zinc-500">
            {transactions.length} transaksi tercatat
          </p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 mb-3 bg-zinc-100 p-1 rounded-xl">
        {[
          { label: 'Semua', value: 'ALL' },
          { label: 'Selesai', value: 'COMPLETED' },
          { label: 'Dibatalkan', value: 'CANCELLED' },
        ].map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => setFilterStatus(tab.value as 'ALL' | 'COMPLETED' | 'CANCELLED')}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              filterStatus === tab.value
                ? 'bg-white text-zinc-900 shadow-xs'
                : 'text-zinc-500 hover:text-zinc-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content List */}
      <div className="flex-1 overflow-y-auto space-y-2.5 pb-20">
        {loading ? (
          <div className="text-center py-12 text-xs text-zinc-400">
            Memuat riwayat transaksi...
          </div>
        ) : transactions.length === 0 ? (
          /* Empty State (Mockup 7) */
          <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
            <div className="w-16 h-16 rounded-2xl bg-zinc-100 border border-zinc-200 flex items-center justify-center text-zinc-400 mb-3 shadow-xs">
              <ClipboardList className="w-8 h-8 text-amber-500" />
            </div>
            <h3 className="text-sm font-bold text-zinc-700 mb-1">
              Belum Ada Transaksi
            </h3>
            <p className="text-xs text-zinc-400 max-w-55">
              Transaksi yang sudah selesai akan muncul di sini
            </p>
          </div>
        ) : (
          /* Filled State (Mockup 8) */
          transactions.map((t) => {
            const isCompleted = t.status === 'COMPLETED';

            return (
              <Link
                key={t.id}
                href={`/riwayat/${t.id}`}
                className="block bg-white rounded-2xl p-4 border border-zinc-100 hover:border-blue-200 transition-all shadow-xs active:scale-[0.99]"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        isCompleted ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-500'
                      }`}
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="w-4 h-4" />
                      ) : (
                        <XCircle className="w-4 h-4" />
                      )}
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-zinc-900 leading-tight">
                        {t.nama_pembeli || 'Pelanggan Umum'}
                      </h4>
                      <p className="text-[11px] text-zinc-400 mt-0.5">
                        {formatTanggalIndonesia(t.tanggal_transaksi)}
                      </p>
                    </div>
                  </div>

                  {/* Nominal Total */}
                  <div className="text-right">
                    <div
                      className={`text-sm font-black ${
                        isCompleted ? 'text-emerald-600' : 'text-zinc-400 line-through'
                      }`}
                    >
                      {formatRupiah(t.total)}
                    </div>
                    <span className="text-[10px] text-zinc-400 font-medium">
                      {t.itemCount || 1} item
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2.5 mt-2 border-t border-zinc-50 text-[11px]">
                  <span className="font-mono text-zinc-400">{t.no_faktur}</span>
                  <div className="flex items-center gap-1 text-blue-600 font-medium">
                    <span>Lihat Detail</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              </Link>
            );
          })
        )}
      </div>
    </div>
  );
}
