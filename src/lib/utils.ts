import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { SATUAN_OPTIONS } from './constants';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format angka ke format mata uang Rupiah
 * Contoh: 25000 -> "Rp 25.000"
 */
export function formatRupiah(value: number | string | null | undefined): string {
  if (value === null || value === undefined || isNaN(Number(value))) {
    return 'Rp 0';
  }
  const num = typeof value === 'string' ? parseFloat(value) : value;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(num);
}

/**
 * Format kuantitas dengan satuan (misal 0.5 kg atau 2 pcs)
 */
export function formatKuantitas(jumlah: number, satuan: string): string {
  const isPecahan = jumlah % 1 !== 0;
  const formattedNum = isPecahan
    ? new Intl.NumberFormat('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 3 }).format(jumlah)
    : new Intl.NumberFormat('id-ID').format(jumlah);
  return `${formattedNum} ${satuan}`;
}

/**
 * Cek apakah satuan produk mengizinkan desimal/pecahan
 */
export function checkAllowDecimal(satuan: string): boolean {
  const opt = SATUAN_OPTIONS.find((s) => s.value.toLowerCase() === satuan.toLowerCase());
  return opt ? opt.allowDecimal : false;
}

/**
 * Generate kode barcode internal unik (Code 128 compliant)
 * Format: KC + 8 digit timestamp/random (contoh: KC84920184)
 */
export function generateInternalBarcode(): string {
  const now = Date.now().toString().slice(-6);
  const rand = Math.floor(10 + Math.random() * 90).toString();
  return `KC${now}${rand}`;
}

/**
 * Format tanggal dalam Bahasa Indonesia
 */
export function formatTanggalIndonesia(dateString: string | Date): string {
  const d = typeof dateString === 'string' ? new Date(dateString) : dateString;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}
