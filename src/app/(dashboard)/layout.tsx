'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';
import { CartProvider, useCart } from '@/hooks/use-cart';
import { Header } from '@/components/layout/header';
import { BottomNav } from '@/components/layout/bottom-nav';
import { TOKO_INFO } from '@/lib/constants';

function getPageHeaderMeta(pathname: string): { title: string; subtitle: string } {
  if (pathname.startsWith('/dashboard')) {
    return { title: 'Dashboard', subtitle: TOKO_INFO.nama };
  }
  if (pathname.startsWith('/kasir')) {
    return { title: 'Kasir Cahaya 15', subtitle: 'Transaksi & Scan Barcode' };
  }
  if (pathname.startsWith('/produk')) {
    return { title: 'Produk & Stok', subtitle: TOKO_INFO.nama };
  }
  if (pathname.startsWith('/riwayat/')) {
    return { title: 'Detail Transaksi', subtitle: 'Nota & Status Penjualan' };
  }
  if (pathname.startsWith('/riwayat')) {
    return { title: 'Riwayat Transaksi', subtitle: TOKO_INFO.nama };
  }
  if (pathname.startsWith('/laporan')) {
    return { title: 'Laporan & Rekap', subtitle: TOKO_INFO.nama };
  }
  if (pathname.startsWith('/stok/barang-masuk')) {
    return { title: 'Barang Masuk', subtitle: 'Manajemen Persediaan' };
  }
  if (pathname.startsWith('/stok/penyesuaian')) {
    return { title: 'Penyesuaian Stok', subtitle: 'Stok Opname Fisik' };
  }
  return { title: 'Kasir Cahaya 15', subtitle: TOKO_INFO.tagline };
}

function DashboardHeader() {
  const pathname = usePathname();
  const headerMeta = getPageHeaderMeta(pathname);

  return <Header title={headerMeta.title} subtitle={headerMeta.subtitle} />;
}

function DashboardContent({ children }: { children: React.ReactNode }) {
  const { totalItem } = useCart();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
      {/* Header navigasi atas dengan menu stok, laporan, & logout */}
      <React.Suspense
        fallback={
          <header className="sticky top-0 z-30 h-14.25 bg-white border-b border-zinc-100 print:hidden" />
        }
      >
        <DashboardHeader />
      </React.Suspense>

      {/* Container utama lebar HP (mobile-first) */}
      <main className="w-full max-w-md mx-auto flex-1 flex flex-col pb-20 print:pb-0">
        <React.Suspense fallback={<div className="p-4 text-center text-xs text-zinc-400">Memuat...</div>}>
          {children}
        </React.Suspense>
      </main>

      {/* Navigasi bawah tetap */}
      <React.Suspense fallback={<div className="fixed bottom-0 h-16 w-full bg-white border-t border-zinc-200 print:hidden" />}>
        <BottomNav cartItemCount={totalItem} />
      </React.Suspense>
    </div>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <CartProvider>
      <DashboardContent>{children}</DashboardContent>
    </CartProvider>
  );
}
