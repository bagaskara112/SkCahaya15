'use client';

import * as React from 'react';
import { CartProvider, useCart } from '@/hooks/use-cart';
import { BottomNav } from '@/components/layout/bottom-nav';

function DashboardContent({ children }: { children: React.ReactNode }) {
  const { totalItem } = useCart();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
      {/* Container utama lebar HP (mobile-first) */}
      <main className="w-full max-w-md mx-auto flex-1 flex flex-col pb-20">
        <React.Suspense fallback={<div className="p-4 text-center text-xs text-zinc-400">Memuat...</div>}>
          {children}
        </React.Suspense>
      </main>

      {/* Navigasi bawah tetap */}
      <React.Suspense fallback={<div className="fixed bottom-0 h-16 w-full bg-white border-t border-zinc-200" />}>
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
