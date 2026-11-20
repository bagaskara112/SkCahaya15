'use client';

import * as React from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { Camera, X, AlertCircle, Zap, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface BarcodeScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScanSuccess: (decodedText: string) => void;
}

// Beeper audio via Web Audio API
function playScanBeep() {
  try {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;

    const ctx = new AudioContextClass();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime); // 880Hz (A5)
    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.12);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.12);
  } catch {
    // Silent fallback
  }
}

export function BarcodeScannerModal({
  isOpen,
  onClose,
  onScanSuccess,
}: BarcodeScannerModalProps) {
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [isStarting, setIsStarting] = React.useState(false);
  const [hasTorch, setHasTorch] = React.useState(false);
  const [isTorchOn, setIsTorchOn] = React.useState(false);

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
      console.warn('Silent scanner cleanup:', e);
    } finally {
      scannerRef.current = null;
      isStoppingRef.current = false;
      setIsTorchOn(false);
      setHasTorch(false);
    }
  }, []);

  // Toggle senter / flashlight jika didukung kamera HP
  const handleToggleTorch = async () => {
    if (!scannerRef.current || !hasTorch) return;
    try {
      const nextState = !isTorchOn;
      await scannerRef.current.applyVideoConstraints({
        advanced: [{ torch: nextState } as unknown as MediaTrackConstraintSet],
      });
      setIsTorchOn(nextState);
    } catch (e) {
      console.warn('Failed to toggle torch:', e);
    }
  };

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
        if (scannerRef.current) {
          await safeStopScanner();
        }

        if (!isMounted) return;

        // Inisialisasi scanner dengan format lengkap dan akselerasi native BarcodeDetector
        const scanner = new Html5Qrcode(scannerId, {
          formatsToSupport: [
            Html5QrcodeSupportedFormats.EAN_13,
            Html5QrcodeSupportedFormats.EAN_8,
            Html5QrcodeSupportedFormats.CODE_128,
            Html5QrcodeSupportedFormats.CODE_39,
            Html5QrcodeSupportedFormats.UPC_A,
            Html5QrcodeSupportedFormats.UPC_E,
            Html5QrcodeSupportedFormats.QR_CODE,
          ],
          useBarCodeDetectorIfSupported: true,
          experimentalFeatures: {
            useBarCodeDetectorIfSupported: true,
          },
          verbose: false,
        });
        scannerRef.current = scanner;

        // Config: scan seluruh bidang frame (tanpa qrbox kaku yang memotong video)
        // agar barcode langsung terdeteksi dari sudut dan jarak mana pun
        const scanConfig = {
          fps: 15,
          disableFlip: false,
          videoConstraints: {
            facingMode: { ideal: 'environment' },
            width: { min: 640, ideal: 1280, max: 1920 },
            height: { min: 480, ideal: 720, max: 1080 },
          },
        };

        await scanner.start(
          { facingMode: 'environment' },
          scanConfig,
          async (decodedText) => {
            if (!isMounted || isStoppingRef.current) return;

            // Feedback suara beep & getar
            playScanBeep();
            if (navigator.vibrate) {
              try {
                navigator.vibrate(80);
              } catch {
                // Silent
              }
            }

            await safeStopScanner();

            if (isMounted) {
              onScanSuccess(decodedText);
              onClose();
            }
          },
          () => {
            // Callback frame scan diam saat belum terdeteksi
          }
        );

        // Periksa apakah kamera mendukung senter (torch)
        try {
          const track = scanner.getRunningTrackCameraCapabilities();
          if (track && track.torchFeature && track.torchFeature().isSupported()) {
            setHasTorch(true);
          }
        } catch {
          // Silent
        }
      } catch (err: unknown) {
        if (!isMounted) return;
        console.error('Camera scan error:', err);
        const msg =
          err instanceof Error
            ? err.message
            : 'Tidak dapat mengakses kamera. Pastikan izin kamera telah diberikan.';
        setErrorMessage(
          msg.includes('NotAllowedError') || msg.includes('Permission')
            ? 'Izin kamera ditolak. Silakan izinkan akses kamera di pengaturan browser Anda.'
            : 'Kamera tidak dapat diakses atau browser membatasi kamera (pastikan menggunakan koneksi HTTPS atau localhost).'
        );
      } finally {
        if (isMounted) setIsStarting(false);
      }
    };

    const timer = setTimeout(startScanner, 200);

    return () => {
      isMounted = false;
      clearTimeout(timer);
      safeStopScanner();
    };
  }, [isOpen, safeStopScanner, onScanSuccess, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/85 backdrop-blur-xs">
      <div className="relative w-full max-w-sm bg-zinc-950 rounded-3xl overflow-hidden shadow-2xl border border-zinc-800 flex flex-col">
        {/* Header bar */}
        <div className="flex items-center justify-between px-4 py-3 bg-zinc-900 border-b border-zinc-800">
          <div className="flex items-center gap-2 text-white">
            <Camera className="w-5 h-5 text-blue-400" />
            <span className="text-sm font-bold">Pindai Barcode Produk</span>
          </div>
          <div className="flex items-center gap-2">
            {hasTorch && (
              <button
                type="button"
                onClick={handleToggleTorch}
                className={`p-1.5 rounded-full transition-colors ${
                  isTorchOn ? 'bg-amber-400 text-zinc-950' : 'bg-zinc-800 text-zinc-300 hover:text-white'
                }`}
                title="Nyalakan Lampu Senter"
              >
                <Zap className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                safeStopScanner().then(onClose);
              }}
              className="p-1.5 rounded-full text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Camera Viewport */}
        <div className="relative w-full bg-black min-h-[300px] flex items-center justify-center overflow-hidden">
          <div id="kasir-barcode-reader" className="w-full h-full min-h-[300px]" />

          {/* Visual Aiming Reticle (Garis Panduan Laser Merah) */}
          <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center p-4">
            <div className="w-[85%] max-w-[280px] h-36 border-2 border-blue-400/80 rounded-2xl relative flex items-center justify-center shadow-lg shadow-blue-500/10">
              {/* Pojok-pojok target focus */}
              <div className="absolute top-0 left-0 w-4 h-4 border-t-4 border-l-4 border-blue-400 -mt-1 -ml-1 rounded-tl-lg" />
              <div className="absolute top-0 right-0 w-4 h-4 border-t-4 border-r-4 border-blue-400 -mt-1 -mr-1 rounded-tr-lg" />
              <div className="absolute bottom-0 left-0 w-4 h-4 border-b-4 border-l-4 border-blue-400 -mb-1 -ml-1 rounded-bl-lg" />
              <div className="absolute bottom-0 right-0 w-4 h-4 border-b-4 border-r-4 border-blue-400 -mb-1 -mr-1 rounded-br-lg" />

              {/* Garis Laser Animasi */}
              <div className="w-full h-0.5 bg-gradient-to-r from-transparent via-red-500 to-transparent shadow-[0_0_8px_rgba(239,68,68,0.8)] animate-pulse" />
            </div>

            <span className="text-[11px] text-zinc-300 bg-black/70 px-3 py-1 rounded-full font-medium mt-3 backdrop-blur-xs">
              Arahkan garis merah ke barcode barang
            </span>
          </div>

          {/* Loading state saat kamera terbuka */}
          {isStarting && (
            <div className="absolute inset-0 bg-black/85 flex flex-col items-center justify-center text-zinc-300 gap-2">
              <RefreshCw className="w-7 h-7 text-blue-400 animate-spin" />
              <span className="text-xs font-medium">Membuka kamera HP...</span>
            </div>
          )}
        </div>

        {/* Error State */}
        {errorMessage && (
          <div className="p-4 bg-rose-950/70 border-t border-rose-900 flex flex-col gap-2.5">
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
              className="text-white border-zinc-700 hover:bg-zinc-800 text-xs"
            >
              Tutup & Gunakan Pencarian Manual
            </Button>
          </div>
        )}

        {/* Tips Bawah */}
        <div className="p-3 bg-zinc-900/90 border-t border-zinc-800/80 flex items-center justify-between text-[11px] text-zinc-400">
          <span>💡 Jaga jarak 15-25 cm agar fokus tajam</span>
          <button
            type="button"
            onClick={() => {
              safeStopScanner().then(onClose);
            }}
            className="text-blue-400 hover:underline font-semibold"
          >
            Input Manual
          </button>
        </div>
      </div>
    </div>
  );
}
