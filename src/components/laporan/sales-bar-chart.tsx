'use client';

import * as React from 'react';
import { BarChart3 } from 'lucide-react';
import type { ChartBucket } from '@/lib/reports';
import { formatRupiahRingkas } from '@/lib/reports';
import { formatRupiah, cn } from '@/lib/utils';

interface SalesBarChartProps {
  title: string;
  subtitle?: string;
  data: ChartBucket[];
  loading?: boolean;
}

export function SalesBarChart({ title, subtitle, data, loading = false }: SalesBarChartProps) {
  const [metric, setMetric] = React.useState<'omzet' | 'laba'>('omzet');
  const [selectedKey, setSelectedKey] = React.useState<string | null>(null);

  const values = data.map((d) => (metric === 'omzet' ? d.omzet : Math.max(0, d.laba)));
  const maxValue = Math.max(...values, 0);
  const hasAnyValue = data.some((d) => d.omzet > 0 || d.laba !== 0 || d.transaksi > 0);

  const activeBucket = React.useMemo(() => {
    if (!data.length) return null;
    if (selectedKey) {
      const found = data.find((d) => d.key === selectedKey);
      if (found) return found;
    }
    // Secara default pilih batang dengan nilai tertinggi
    return data.reduce((best, curr) => {
      const currVal = metric === 'omzet' ? curr.omzet : curr.laba;
      const bestVal = metric === 'omzet' ? best.omzet : best.laba;
      return currVal >= bestVal ? curr : best;
    }, data[0]);
  }, [data, selectedKey, metric]);

  const isScrollable = data.length > 9;

  return (
    <section className="bg-white rounded-3xl p-4 border border-zinc-100 shadow-xs">
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="min-w-0">
          <h3 className="text-xs font-bold text-zinc-900 flex items-center gap-1.5">
            <BarChart3 className="w-4 h-4 text-blue-600 shrink-0" />
            <span className="truncate">{title}</span>
          </h3>
          {subtitle && (
            <p className="text-[11px] text-zinc-500 mt-0.5">{subtitle}</p>
          )}
        </div>

        <div className="flex items-center bg-zinc-100 p-0.5 rounded-lg shrink-0 print:hidden">
          <button
            type="button"
            onClick={() => setMetric('omzet')}
            className={cn(
              'px-2 py-1 text-[10px] font-semibold rounded-md transition-all',
              metric === 'omzet'
                ? 'bg-white text-blue-700 shadow-xs'
                : 'text-zinc-500 hover:text-zinc-800'
            )}
          >
            Omzet
          </button>
          <button
            type="button"
            onClick={() => setMetric('laba')}
            className={cn(
              'px-2 py-1 text-[10px] font-semibold rounded-md transition-all',
              metric === 'laba'
                ? 'bg-white text-emerald-700 shadow-xs'
                : 'text-zinc-500 hover:text-zinc-800'
            )}
          >
            Laba
          </button>
        </div>
      </div>

      {loading ? (
        <div className="h-44 flex items-end gap-2 px-1 pt-6 pb-2 animate-pulse">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="flex-1 flex flex-col items-center gap-2">
              <div
                className="w-full bg-zinc-100 rounded-t-lg"
                style={{ height: `${30 + ((i * 19) % 70)}%` }}
              />
              <div className="h-2.5 w-6 bg-zinc-100 rounded" />
            </div>
          ))}
        </div>
      ) : !hasAnyValue ? (
        <div className="h-36 flex flex-col items-center justify-center text-center bg-slate-50 rounded-2xl border border-dashed border-zinc-200 px-4">
          <BarChart3 className="w-6 h-6 text-zinc-300 mb-1.5" />
          <p className="text-xs font-medium text-zinc-500">Belum ada penjualan selesai pada rentang ini</p>
          <p className="text-[11px] text-zinc-400 mt-0.5">Grafik akan terisi otomatis setelah ada transaksi.</p>
        </div>
      ) : (
        <>
          {/* Ringkasan titik terpilih (ramah sentuh di HP) */}
          {activeBucket && (
            <div className="mb-3 px-3 py-2 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-2 text-[11px]">
              <div className="min-w-0">
                <span className="font-semibold text-zinc-800 block truncate">
                  {activeBucket.fullLabel}
                </span>
                <span className="text-zinc-500">
                  {activeBucket.transaksi} transaksi selesai
                </span>
              </div>
              <div className="text-right shrink-0">
                <span
                  className={cn(
                    'text-xs font-black block',
                    metric === 'omzet' ? 'text-blue-600' : 'text-emerald-600'
                  )}
                >
                  {formatRupiah(metric === 'omzet' ? activeBucket.omzet : activeBucket.laba)}
                </span>
                <span className="text-[10px] text-zinc-400">
                  {metric === 'omzet'
                    ? `Laba ${formatRupiahRingkas(activeBucket.laba)}`
                    : `Omzet ${formatRupiahRingkas(activeBucket.omzet)}`}
                </span>
              </div>
            </div>
          )}

          {/* Area batang grafik */}
          <div className={cn(isScrollable && 'overflow-x-auto pb-1')}>
            <div
              className={cn(
                'flex items-end gap-1.5 h-36 pt-5 px-0.5',
                isScrollable ? 'min-w-max' : 'w-full'
              )}
            >
              {data.map((bucket) => {
                const rawVal = metric === 'omzet' ? bucket.omzet : bucket.laba;
                const displayVal = Math.max(0, rawVal);
                const heightPct =
                  maxValue > 0 && displayVal > 0
                    ? Math.max(8, Math.round((displayVal / maxValue) * 100))
                    : 0;
                const isSelected = activeBucket?.key === bucket.key;

                return (
                  <button
                    key={bucket.key}
                    type="button"
                    onClick={() => setSelectedKey(bucket.key)}
                    aria-label={`${bucket.fullLabel}: ${formatRupiah(rawVal)}`}
                    className={cn(
                      'flex flex-col items-center justify-end h-full group focus:outline-none',
                      isScrollable ? 'w-8 shrink-0' : 'flex-1 min-w-0'
                    )}
                  >
                    <span
                      className={cn(
                        'text-[9px] font-semibold mb-1 leading-none truncate max-w-full transition-opacity',
                        displayVal > 0 && isSelected
                          ? metric === 'omzet'
                            ? 'text-blue-700'
                            : 'text-emerald-700'
                          : 'text-zinc-400 opacity-0 group-hover:opacity-100'
                      )}
                    >
                      {displayVal > 0 ? formatRupiahRingkas(displayVal) : ''}
                    </span>

                    <div className="w-full flex-1 flex items-end justify-center px-0.5">
                      <div
                        className={cn(
                          'w-full max-w-[28px] rounded-t-lg transition-all duration-300',
                          heightPct === 0
                            ? 'h-1 bg-zinc-100'
                            : metric === 'omzet'
                            ? isSelected
                              ? 'bg-blue-600 shadow-xs'
                              : 'bg-blue-200 hover:bg-blue-400'
                            : isSelected
                            ? 'bg-emerald-600 shadow-xs'
                            : 'bg-emerald-200 hover:bg-emerald-400'
                        )}
                        style={heightPct > 0 ? { height: `${heightPct}%` } : undefined}
                      />
                    </div>

                    <span
                      className={cn(
                        'text-[10px] mt-1.5 leading-none truncate max-w-full',
                        isSelected ? 'font-bold text-zinc-900' : 'text-zinc-500'
                      )}
                    >
                      {bucket.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          {isScrollable && (
            <p className="text-[10px] text-zinc-400 mt-1 text-center print:hidden">
              Geser ke samping untuk melihat seluruh tanggal
            </p>
          )}
        </>
      )}
    </section>
  );
}
