# 🏪 Kasir Cahaya 15
## Sistem Kasir Berbasis Web (Mobile-First POS) Toko Sembako Cahaya 15 – Nglegok, Blitar

Aplikasi Point of Sale (POS) berbasis web modern, responsif, dan dioptimalkan khusus untuk smartphone Android. Dirancang untuk mempercepat transaksi penjualan langsung, manajemen stok sembako, pemindaian barcode dengan kamera HP, pencetakan nota thermal 58mm, dan laporan keuntungan kotor.

---

## 📱 Fitur Utama

1. **Kasir & Keranjang Cepat:**
   - Pemindaian barcode kamera HP Android (EAN-13, EAN-8, Code 128, UPC).
   - Pencarian produk manual sebagai alternatif cepat.
   - Perhitungan total, uang diterima, dan kembalian secara otomatis.
   - Dukungan kuantitas desimal/pecahan untuk barang timbang (contoh: beras 0,5 kg) dan bilangan bulat untuk unit/pcs/pack.
   - Pencegahan stok negatif dan transaksi atomik.

2. **Pengelolaan Produk & Barcode:**
   - Tambah, ubah, dan nonaktifkan produk.
   - Dukungan barcode pabrik dan pembuatan barcode internal otomatis (**Code 128**).
   - Unduh gambar barcode internal (gambar barcode bersih tanpa harga/teks sesuai standar cetak).
   - Indikator peringatan stok menipis (ketika stok mencapai batas minimum).

3. **Stok & Persediaan:**
   - Pencatatan barang masuk sederhana (jumlah, tanggal, keterangan).
   - Penyesuaian stok fisik (menampilkan selisih hitung fisik vs sistem).
   - Catatan mutasi stok lengkap untuk setiap barang masuk, penjualan, pembatalan, dan penyesuaian.

4. **Riwayat Transaksi & Pembatalan:**
   - Riwayat transaksi berstatus selesai dan dibatalkan.
   - Detail transaksi lengkap dengan snapshot harga modal dan harga jual saat transaksi berlangsung.
   - Pembatalan transaksi aman: status diubah menjadi `CANCELLED`, stok dikembalikan otomatis, dan nilai refund tunai dicatat.

5. **Nota & Printer Thermal:**
   - Format standar thermal 58 mm.
   - Identitas toko lengkap: *Toko Sembako Cahaya 15, Dusun Palulo RT 01/RW 10, Nglegok, Blitar*.
   - Dialog cetak langsung dari browser ke printer Bluetooth (Kasmini MP-58C) / cetak PDF.

6. **Laporan:**
   - Laporan penjualan (omzet, jumlah transaksi, barang terjual).
   - Laporan keuntungan kotor (dihitung dari selisih harga jual dan harga modal snapshot).
   - Filter periode: Hari ini, 7 hari terakhir, dan bulan ini.
   - Transaksi batal otomatis dikecualikan dari perhitungan omzet dan keuntungan.

---

## 🛠️ Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack, TypeScript)
- **Database & Backend:** Supabase (PostgreSQL) + `@supabase/ssr`
- **Styling:** Tailwind CSS 4 (Mobile-First)
- **Kamera / Barcode Scanner:** `html5-qrcode`
- **Barcode Generator:** `JsBarcode` (Code 128)
- **Icon:** `lucide-react`

---

## 🚀 Panduan Setup & Menjalankan Aplikasi

### 1. Prasyarat
- Node.js versi 18+ (disarankan Node.js 20 atau 22)
- Akun dan project database di [Supabase](https://supabase.com)

### 2. Konfigurasi Environment Variables
Salin file `.env.example` menjadi `.env.local`:
```bash
cp .env.example .env.local
```
Lalu isi kredensial dari dashboard Supabase Anda (**Project Settings > API**):
```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOi...
```

### 3. Menjalankan Database Migrations di Supabase
Buka **SQL Editor** pada dashboard Supabase Anda:
1. Buka file `supabase/migrations/001_initial_schema.sql`, salin seluruh isinya, dan klik **Run**. File ini akan membuat:
   - 5 tabel utama (`admin`, `produk`, `penjualan`, `detail_penjualan`, `mutasi_stok`)
   - Generator nomor faktur (`KC15-YYYYMMDD-XXXX`)
   - Stored procedures atomik (`checkout_transaksi`, `batalkan_transaksi`, `tambah_barang_masuk`, `sesuaikan_stok`)
   - Kebijakan keamanan Row Level Security (RLS)
2. (Opsional) Buka file `supabase/seed.sql`, salin isinya, dan klik **Run** untuk memasukkan produk contoh toko sembako (Aqua galon, beras ramos, minyak goreng, gula, indomie, telur, dll).

### 4. Menjalankan Aplikasi Lokal
Jalankan development server:
```bash
npm run dev
```
Buka browser di HP atau laptop: `http://localhost:3000`

### 5. Akses Akun Pemilik
- Pada halaman Login, Anda dapat menekan tautan **"Inisialisasi Akun Pemilik Toko Pertama Kali"** untuk menyiapkan akun demo pertama (`username: cahaya15`, `password: cahaya15123`).
- Atau daftarkan username pemilik baru di Supabase Auth.
