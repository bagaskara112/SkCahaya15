'use client';

import * as React from 'react';

export interface CartItem {
  id: string; // produk_id
  nama: string;
  barcode: string;
  satuan: string;
  allowDecimal: boolean;
  hargaJual: number;
  hargaModal: number;
  stokTersedia: number;
  qty: number;
}

interface CartContextType {
  items: CartItem[];
  addItem: (product: {
    id: string;
    nama_produk: string;
    barcode: string;
    satuan: string;
    allow_decimal: boolean;
    harga_jual: number;
    harga_modal: number;
    stok: number;
  }, jumlah?: number) => { success: boolean; message?: string };
  updateQty: (id: string, qty: number) => { success: boolean; message?: string };
  removeItem: (id: string) => void;
  clearCart: () => void;
  totalItem: number;
  subtotal: number;
}

const CartContext = React.createContext<CartContextType | null>(null);

const STORAGE_KEY = 'kasir_cahaya15_cart';

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = React.useState<CartItem[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to load cart', e);
      }
    }
    return [];
  });

  // Save to localStorage
  React.useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (e) {
      console.error('Failed to save cart', e);
    }
  }, [items]);

  const addItem = (product: {
    id: string;
    nama_produk: string;
    barcode: string;
    satuan: string;
    allow_decimal: boolean;
    harga_jual: number;
    harga_modal: number;
    stok: number;
  }, jumlah = 1) => {
    if (product.stok <= 0) {
      return { success: false, message: `Stok ${product.nama_produk} habis!` };
    }

    const existingIndex = items.findIndex((i) => i.id === product.id);

    if (existingIndex > -1) {
      const existing = items[existingIndex];
      const newQty = existing.qty + jumlah;

      if (newQty > product.stok) {
        return {
          success: false,
          message: `Stok tidak cukup! Tersedia: ${product.stok} ${product.satuan}`,
        };
      }

      const updated = [...items];
      updated[existingIndex] = { ...existing, qty: newQty };
      setItems(updated);
      return { success: true };
    } else {
      if (jumlah > product.stok) {
        return {
          success: false,
          message: `Stok tidak cukup! Tersedia: ${product.stok} ${product.satuan}`,
        };
      }

      setItems((prev) => [
        ...prev,
        {
          id: product.id,
          nama: product.nama_produk,
          barcode: product.barcode,
          satuan: product.satuan,
          allowDecimal: product.allow_decimal,
          hargaJual: Number(product.harga_jual),
          hargaModal: Number(product.harga_modal),
          stokTersedia: Number(product.stok),
          qty: jumlah,
        },
      ]);
      return { success: true };
    }
  };

  const updateQty = (id: string, qty: number) => {
    const item = items.find((i) => i.id === id);
    if (!item) return { success: false, message: 'Item tidak ditemukan' };

    if (qty <= 0) {
      removeItem(id);
      return { success: true };
    }

    if (!item.allowDecimal && qty % 1 !== 0) {
      return {
        success: false,
        message: `Satuan ${item.satuan} hanya menerima bilangan bulat`,
      };
    }

    if (qty > item.stokTersedia) {
      return {
        success: false,
        message: `Stok tidak mencukupi! Tersedia: ${item.stokTersedia} ${item.satuan}`,
      };
    }

    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, qty: Number(qty) } : i))
    );
    return { success: true };
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const clearCart = () => {
    setItems([]);
  };

  const totalItem = items.reduce((sum, item) => sum + (item.allowDecimal ? 1 : item.qty), 0);
  const subtotal = items.reduce((sum, item) => sum + item.hargaJual * item.qty, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        updateQty,
        removeItem,
        clearCart,
        totalItem,
        subtotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = React.useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
