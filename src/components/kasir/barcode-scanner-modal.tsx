'use client';

import * as React from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { Camera, X, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface BarcodeScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScanSuccess: (decodedText: string) => void;
}

export function BarcodeScannerModal({
  isOpen,
  onClose,
  onScanSuccess,
}: BarcodeScannerModalProps) {
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [isStarting, setIsStarting] = React.useState(false);
  const scannerRef = React.useRef<Html5Qrcode | null>(null);
  const isStoppingRef = React.useRef(false);

  const safeStopScanner = React.useCallback(async () => {
    if (!scannerRef.current || isStoppingRef.current) return;
    isStoppingRef.current = true;

    try {
      if (scannerRef.current.isScanning) {
        await scannerRef.current.stop();
      }
      scannerRef.current.clear();
    } catch (e) {
      // Abaikan error transisi saat komponen unmount
      console.warn('Silent scanner cleanup:', e);
    } finally {
      scannerRef.current = null;
      isStoppingRef.current = false;
    }
  }, []);

  React.useEffect(() => {
    if (!isOpen) {
      safeStopScanner();
      return;
    }

    let isMounted = true;
    const scannerId = 'kasir-barcode-reader';

    const startScanner = async () => {
      setIsStarting(true);
      setErrorMessage(null);

      try {
        // Pastikan scanner sebelumnya dibersihkan
        if (scannerRef.current) {
          await safeStopScanner();
        }

        if (!isMounted) return;

        const scanner = new Html5Qrcode(scannerId, {
          formatsToSupport: [
            Html5QrcodeSupportedFormats.EAN_13,
            Html5QrcodeSupportedFormats.EAN_8,
            Html5QrcodeSupportedFormats.CODE_128,
            Html5QrcodeSupportedFormats.UPC_A,
            Html5QrcodeSupportedFormats.UPC_E,
            Html5QrcodeSupportedFormats.QR_CODE,
          ],
          verbose: false,
        });
        scannerRef.current = scanner;

        const config = {
          fps: 15,
          qrbox: { width: 280, height: 160 },
          aspectRatio: 1.0,
        };

        await scanner.start(
          { facingMode: 'environment' },
          config,
          async (decodedText) => {
            if (!isMounted || isStoppingRef.current) return;

            if (navigator.vibrate) {
              try {
                navigator.vibrate(100);
              // eslint-disable-next-line @typescript-eslint/no-unused-vars
              } catch (_) {}
            }

            // Hentikan scanner dengan aman sebelum memanggil callback
            await safeStopScanner();

            if (isMounted) {
              onScanSuccess(decodedText);
              onClose();
            }
          },
          () => {
            // Callback silent saat frame kamera belum mendeteksi barcode
          }
        );
      } catch (err: unknown) {
        if (!isMounted) return;
        console.error('Camera scan error:', err);
        const msg =
          err instanceof Error
            ? err.message
            : 'Tidak dapat mengakses kamera. Pastikan izin kamera telah diberikan.';
        setErrorMessage(
          msg.includes('NotAllowedError') || msg.includes('Permission')
            ? 'Izin kamera ditolak. Silakan izinkan akses kamera di browser Anda.'
            : 'Kamera tidak ditemukan atau browser membatasi akses (perlu HTTPS).'
        );
      } finally {
        if (isMounted) setIsStarting(false);
      }
    };

    const timer = setTimeout(startScanner, 250);

    return () => {
      isMounted = false;
      clearTimeout(timer);
      safeStopScanner();
    };
  }, [isOpen, safeStopScanner, onScanSuccess, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
      <div className="relative w-full max-w-sm bg-zinc-950 rounded-3xl overflow-hidden shadow-2xl border border-zinc-800 flex flex-col">
        {/* Header bar */}
        <div className="flex items-center justify-between p-4 bg-zinc-900/80 border-b border-zinc-800">
          <div className="flex items-center gap-2 text-white">
            <Camera className="w-5 h-5 text-blue-400" />
            <span className="text-sm font-semibold">Pindai Barcode Produk</span>
          </div>
          <button
            onClick={() => {
              safeStopScanner().then(onClose);
            }}
            className="p-1.5 rounded-full text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Camera Viewport */}
        <div className="relative w-full aspect-square bg-black flex items-center justify-center overflow-hidden">
          <div id="kasir-barcode-reader" className="w-full h-full" />

          {/* Guide Overlay */}
          <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center">
            <div className="w-70 h-40 border-2 border-dashed border-blue-400 rounded-xl flex items-center justify-center bg-blue-500/5">
              <span className="text-[11px] text-blue-200 bg-black/60 px-2 py-0.5 rounded font-medium">
                Arahkan barcode ke kotak ini
              </span>
            </div>
          </div>

          {isStarting && (
            <div className="absolute inset-0 bg-black/75 flex flex-col items-center justify-center text-zinc-300 gap-2">
              <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
              <span className="text-xs">Menyiapkan kamera HP...</span>
            </div>
          )}
        </div>

        {/* Error State */}
        {errorMessage && (
          <div className="p-4 bg-rose-950/60 border-t border-rose-900 flex flex-col gap-3">
            <div className="flex items-start gap-2 text-rose-300 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                safeStopScanner().then(onClose);
              }}
              className="text-white border-zinc-700 hover:bg-zinc-800"
            >
              Gunakan Pencarian Manual
            </Button>
          </div>
        )}

        {/* Footer info */}
        <div className="p-3 bg-zinc-900 text-center">
          <p className="text-[11px] text-zinc-400">
            Mendukung EAN-13, EAN-8, Code 128, dan UPC
          </p>
        </div>
      </div>
    </div>
  );
}
