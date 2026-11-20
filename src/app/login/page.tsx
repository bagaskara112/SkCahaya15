'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Store, Lock, User, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { createClient } from '@/lib/supabase/client';
import { AUTH_EMAIL_DOMAIN, TOKO_INFO } from '@/lib/constants';

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();

  const [username, setUsername] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [showPassword, setShowPassword] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError('Username dan password wajib diisi');
      return;
    }

    setLoading(true);
    setError(null);

    const email = `${username.trim().toLowerCase()}@${AUTH_EMAIL_DOMAIN}`;

    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        // Jika akun belum dibuat di Supabase, coba register otomatis sebagai inisialisasi awal toko jika perlu
        if (signInError.message.includes('Invalid login credentials')) {
          setError('Username atau password salah. Pastikan kredensial sudah benar.');
        } else {
          setError(signInError.message);
        }
        setLoading(false);
        return;
      }

      if (data.session) {
        router.push('/kasir');
        router.refresh();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Terjadi kesalahan sistem';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center px-4 py-8">
      <div className="w-full max-w-sm flex flex-col items-center">
        {/* Logo Toko */}
        <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-200 text-white mb-3">
          <Store className="w-9 h-9" />
        </div>

        {/* Branding Title */}
        <h1 className="text-2xl font-black text-blue-900 tracking-tight text-center">
          {TOKO_INFO.nama}
        </h1>
        <p className="text-xs text-zinc-500 font-medium mb-8">
          {TOKO_INFO.tagline}
        </p>

        {/* Card Login */}
        <div className="w-full bg-white rounded-3xl p-6 shadow-xl shadow-slate-200/60 border border-slate-100">
          <h2 className="text-sm font-bold text-zinc-800 mb-5">
            Masuk ke Akun Anda
          </h2>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2 text-rose-700 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <Input
              label="Username"
              type="text"
              required
              placeholder="Masukkan username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              leftIcon={<User className="w-4 h-4" />}
              autoCapitalize="none"
              autoComplete="username"
            />

            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              required
              placeholder="Masukkan password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              leftIcon={<Lock className="w-4 h-4" />}
              autoComplete="current-password"
              rightIcon={
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="hover:text-zinc-600 focus:outline-none"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              }
            />

            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                disabled={loading}
              >
                {loading ? 'Memproses...' : '⚡ MASUK'}
              </Button>
            </div>
          </form>

          {/* Quick Autofill Helper */}
          <div className="mt-5 p-3 rounded-2xl bg-blue-50/70 border border-blue-100 flex items-center justify-between">
            <div className="text-left">
              <span className="text-[11px] font-bold text-blue-900 block">Akun Pemilik Toko</span>
              <span className="text-[10px] text-blue-700 font-mono">cahaya15 &bull; cahaya15123</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setUsername('cahaya15');
                setPassword('cahaya15123');
              }}
              className="text-xs bg-white text-blue-700 px-3 py-1.5 rounded-xl font-bold shadow-xs border border-blue-200 hover:bg-blue-50 transition-colors"
            >
              Isi Otomatis
            </button>
          </div>
        </div>

        {/* Footer info */}
        <p className="text-[11px] text-zinc-400 mt-8 text-center max-w-xs">
          Aplikasi Kasir Mobile Toko Sembako Cahaya 15 &bull; Nglegok, Blitar
        </p>
      </div>
    </div>
  );
}
