export interface SatuanOption {
  label: string;
  value: string;
  allowDecimal: boolean;
  contoh: string;
}

export const SATUAN_OPTIONS: SatuanOption[] = [
  { label: 'Pcs', value: 'pcs', allowDecimal: false, contoh: 'Sabun, sampo' },
  { label: 'Unit', value: 'unit', allowDecimal: false, contoh: 'Galon aqua, gas LPG' },
  { label: 'Pack', value: 'pack', allowDecimal: false, contoh: 'Gula sachet, biskuit' },
  { label: 'Bungkus', value: 'bungkus', allowDecimal: false, contoh: 'Mi instan, rokok' },
  { label: 'Botol', value: 'botol', allowDecimal: false, contoh: 'Kecap, minyak goreng botol' },
  { label: 'Dus', value: 'dus', allowDecimal: false, contoh: 'Teh celup kotak, kardus' },
  { label: 'Kg (Kilogram)', value: 'kg', allowDecimal: true, contoh: 'Beras, telur, gula pasir timbang' },
  { label: 'Gram', value: 'gram', allowDecimal: true, contoh: 'Bumbu curah, lada' },
  { label: 'Liter', value: 'liter', allowDecimal: true, contoh: 'Minyak curah, cairan' },
  { label: 'Meter', value: 'meter', allowDecimal: true, contoh: 'Tali rafia, plastik meteran' },
];

export const TOKO_INFO = {
  nama: 'Toko Sembako Cahaya 15',
  tagline: 'Sistem Kasir Cerdas',
  alamat: 'Dusun Palulo RT 01/RW 10, Kelurahan Nglegok, Kecamatan Nglegok, Kabupaten Blitar, Jawa Timur',
  telepon: '', // Sengaja dikosongkan sesuai instruksi
} as const;

export const AUTH_EMAIL_DOMAIN = 'cahaya15.internal';
