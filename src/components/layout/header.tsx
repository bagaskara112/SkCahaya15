'use client';

import * as React from 'react';
import {
  LogOut,
  ArrowLeft,
  Menu,
  LayoutDashboard,
  ShoppingCart,
  PackagePlus,
  Scale,
  BarChart3,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';

interface HeaderProps {
  title?: string;
  subtitle?: string;
  showBack?: boolean;
  onBack?: () => void;
  rightElement?: React.ReactNode;
}

const MENU_ITEMS = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Kasir', href: '/kasir', icon: ShoppingCart },
  { label: 'Barang Masuk', href: '/stok/barang-masuk', icon: PackagePlus },
  { label: 'Penyesuaian Stok', href: '/stok/penyesuaian', icon: Scale },
  { label: 'Laporan & Rekap', href: '/laporan', icon: BarChart3 },
];

export function Header({ title, subtitle, showBack, onBack, rightElement }: HeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const supabase = createClient();
  const [showMenu, setShowMenu] = React.useState(false);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-zinc-100 px-4 py-3 print:hidden">
      <div className="max-w-md mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2 min-w-0">
          {showBack && (
            <button
              type="button"
              onClick={onBack ? onBack : () => router.back()}
              className="p-1.5 -ml-1 text-zinc-600 hover:text-zinc-900 rounded-lg hover:bg-zinc-100 transition-colors"
              aria-label="Kembali"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <div className="min-w-0">
            <h1 className="text-base font-bold text-zinc-900 leading-tight truncate">
              {title || 'Kasir Cahaya 15'}
            </h1>
            {subtitle && (
              <p className="text-xs text-zinc-500 leading-none mt-0.5 truncate">{subtitle}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {rightElement}

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowMenu(!showMenu)}
              className="p-2 text-zinc-600 hover:text-zinc-900 rounded-xl hover:bg-zinc-100 transition-colors"
              title="Menu Tambahan"
              aria-label="Buka menu navigasi"
              aria-expanded={showMenu}
            >
              <Menu className="w-5 h-5" />
            </button>

            {showMenu && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setShowMenu(false)}
                />
                <div className="absolute right-0 top-full mt-1 w-52 bg-white rounded-2xl shadow-xl border border-zinc-100 py-1.5 z-50 animate-scale-up text-left">
                  {MENU_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const isActive =
                      pathname === item.href ||
                      (item.href !== '/' && pathname.startsWith(`${item.href}/`));
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setShowMenu(false)}
                        className={cn(
                          'flex items-center gap-2.5 px-4 py-2.5 text-xs font-medium transition-colors',
                          isActive
                            ? 'bg-blue-50 text-blue-700 font-semibold'
                            : 'text-zinc-700 hover:bg-zinc-50 hover:text-blue-600'
                        )}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                  <div className="my-1 border-t border-zinc-100" />
                  <button
                    type="button"
                    onClick={() => {
                      setShowMenu(false);
                      handleLogout();
                    }}
                    className="w-full text-left px-4 py-2.5 text-xs font-medium text-rose-600 hover:bg-rose-50 flex items-center gap-2.5"
                  >
                    <LogOut className="w-4 h-4 shrink-0" />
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
