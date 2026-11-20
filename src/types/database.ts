export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type BarcodeType = 'FACTORY' | 'INTERNAL';
export type JenisMutasi = 'BARANG_MASUK' | 'PENJUALAN' | 'PEMBATALAN_PENJUALAN' | 'PENYESUAIAN';
export type StatusPenjualan = 'COMPLETED' | 'CANCELLED';
export type MetodePembayaran = 'TUNAI';

export interface Database {
  public: {
    Tables: {
      admin: {
        Row: {
          id: string;
          auth_user_id: string;
          username: string;
          nama: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          auth_user_id: string;
          username: string;
          nama: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          auth_user_id?: string;
          username?: string;
          nama?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      produk: {
        Row: {
          id: string;
          barcode: string;
          barcode_type: BarcodeType;
          nama_produk: string;
          harga_modal: number;
          harga_jual: number;
          satuan: string;
          allow_decimal: boolean;
          stok: number;
          stok_minimum: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          barcode: string;
          barcode_type?: BarcodeType;
          nama_produk: string;
          harga_modal: number;
          harga_jual: number;
          satuan: string;
          allow_decimal?: boolean;
          stok?: number;
          stok_minimum?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          barcode?: string;
          barcode_type?: BarcodeType;
          nama_produk?: string;
          harga_modal?: number;
          harga_jual?: number;
          satuan?: string;
          allow_decimal?: boolean;
          stok?: number;
          stok_minimum?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      penjualan: {
        Row: {
          id: string;
          no_faktur: string;
          tanggal_transaksi: string;
          nama_pembeli: string | null;
          total: number;
          uang_diterima: number;
          kembalian: number;
          metode_pembayaran: MetodePembayaran;
          status: StatusPenjualan;
          cancelled_at: string | null;
          refund_amount: number | null;
          cancel_reason: string | null;
          admin_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          no_faktur?: string;
          tanggal_transaksi?: string;
          nama_pembeli?: string | null;
          total: number;
          uang_diterima: number;
          kembalian: number;
          metode_pembayaran?: MetodePembayaran;
          status?: StatusPenjualan;
          cancelled_at?: string | null;
          refund_amount?: number | null;
          cancel_reason?: string | null;
          admin_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          no_faktur?: string;
          tanggal_transaksi?: string;
          nama_pembeli?: string | null;
          total?: number;
          uang_diterima?: number;
          kembalian?: number;
          metode_pembayaran?: MetodePembayaran;
          status?: StatusPenjualan;
          cancelled_at?: string | null;
          refund_amount?: number | null;
          cancel_reason?: string | null;
          admin_id?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      detail_penjualan: {
        Row: {
          id: string;
          penjualan_id: string;
          produk_id: string;
          nama_produk_saat_transaksi: string;
          barcode_saat_transaksi: string;
          satuan_saat_transaksi: string;
          jumlah: number;
          harga_modal_saat_transaksi: number;
          harga_jual_saat_transaksi: number;
          subtotal: number;
        };
        Insert: {
          id?: string;
          penjualan_id: string;
          produk_id: string;
          nama_produk_saat_transaksi: string;
          barcode_saat_transaksi: string;
          satuan_saat_transaksi: string;
          jumlah: number;
          harga_modal_saat_transaksi: number;
          harga_jual_saat_transaksi: number;
          subtotal: number;
        };
        Update: {
          id?: string;
          penjualan_id?: string;
          produk_id?: string;
          nama_produk_saat_transaksi?: string;
          barcode_saat_transaksi?: string;
          satuan_saat_transaksi?: string;
          jumlah?: number;
          harga_modal_saat_transaksi?: number;
          harga_jual_saat_transaksi?: number;
          subtotal?: number;
        };
        Relationships: [
          {
            foreignKeyName: "detail_penjualan_penjualan_id_fkey";
            columns: ["penjualan_id"];
            isOneToOne: false;
            referencedRelation: "penjualan";
            referencedColumns: ["id"];
          }
        ];
      };
      mutasi_stok: {
        Row: {
          id: string;
          produk_id: string;
          admin_id: string | null;
          tanggal: string;
          jenis_mutasi: JenisMutasi;
          perubahan_stok: number;
          stok_sebelum: number;
          stok_sesudah: number;
          referensi_penjualan_id: string | null;
          keterangan: string | null;
        };
        Insert: {
          id?: string;
          produk_id: string;
          admin_id?: string | null;
          tanggal?: string;
          jenis_mutasi: JenisMutasi;
          perubahan_stok: number;
          stok_sebelum: number;
          stok_sesudah: number;
          referensi_penjualan_id?: string | null;
          keterangan?: string | null;
        };
        Update: {
          id?: string;
          produk_id?: string;
          admin_id?: string | null;
          tanggal?: string;
          jenis_mutasi?: JenisMutasi;
          perubahan_stok?: number;
          stok_sebelum?: number;
          stok_sesudah?: number;
          referensi_penjualan_id?: string | null;
          keterangan?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "mutasi_stok_produk_id_fkey";
            columns: ["produk_id"];
            isOneToOne: false;
            referencedRelation: "produk";
            referencedColumns: ["id"];
          }
        ];
      };
    };
    Views: Record<string, never>;
    Functions: {
      checkout_transaksi: {
        Args: {
          p_nama_pembeli: string | null;
          p_uang_diterima: number;
          p_items: Json;
        };
        Returns: Json;
      };
      batalkan_transaksi: {
        Args: {
          p_penjualan_id: string;
          p_cancel_reason?: string | null;
        };
        Returns: Json;
      };
      tambah_barang_masuk: {
        Args: {
          p_produk_id: string;
          p_jumlah: number;
          p_tanggal?: string | null;
          p_keterangan?: string | null;
        };
        Returns: Json;
      };
      sesuaikan_stok: {
        Args: {
          p_produk_id: string;
          p_stok_fisik: number;
          p_keterangan?: string | null;
        };
        Returns: Json;
      };
    };
  };
}
