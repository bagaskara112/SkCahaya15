'use client';

import * as React from 'react';
import { LogOut, ArrowLeft, Menu } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

interface HeaderProps {
  title?: string;
  subtitle?: string;
  showBack?: boolean;
  onBack?: () => void;
  rightElement?: React.ReactNode;
}

export function Header({ title, subtitle, showBack, onBack, rightElement }: HeaderProps) {
  const router = useRouter();
  const supabase = createClient();
  const [showMenu, setShowMenu] = React.useState(false);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-zinc-100 px-4 py-3">
      <div className="max-w-md mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2">
          {showBack && (
            <button
              onClick={onBack ? onBack : () => router.back()}
              className="p-1.5 -ml-1 text-zinc-600 hover:text-zinc-900 rounded-lg hover:bg-zinc-100 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <div>
            <h1 className="text-base font-bold text-zinc-900 leading-tight">
              {title || 'Kasir Cahaya 15'}
            </h1>
            {subtitle && (
              <p className="text-xs text-zinc-500 leading-none mt-0.5">{subtitle}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {rightElement}
          
          <div className="relative">
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="p-2 text-zinc-600 hover:text-zinc-900 rounded-xl hover:bg-zinc-100 transition-colors"
              title="Menu Tambahan"
            >
              <Menu className="w-5 h-5" />
            </button>

            {showMenu && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setShowMenu(false)}
                />
                <div className="absolute right-0 top-full mt-1 w-48 bg-white rounded-2xl shadow-xl border border-zinc-100 py-1.5 z-50 animate-scale-up text-left">
                  <Link
                    href="/stok/barang-masuk"
                    onClick={() => setShowMenu(false)}
                    className="block px-4 py-2.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 hover:text-blue-600"
                  >
                    📥 Barang Masuk
                  </Link>
                  <Link
                    href="/stok/penyesuaian"
                    onClick={() => setShowMenu(false)}
                    className="block px-4 py-2.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 hover:text-blue-600"
                  >
                    ⚖️ Penyesuaian Stok
                  </Link>
                  <Link
                    href="/laporan"
                    onClick={() => setShowMenu(false)}
                    className="block px-4 py-2.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 hover:text-blue-600"
                  >
                    📊 Laporan Penjualan & Laba
                  </Link>
                  <div className="my-1 border-t border-zinc-100" />
                  <button
                    onClick={() => {
                      setShowMenu(false);
                      handleLogout();
                    }}
                    className="w-full text-left px-4 py-2.5 text-xs font-medium text-rose-600 hover:bg-rose-50 flex items-center gap-2"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Logout
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
