'use client';

import * as React from 'react';
import { BrowserMultiFormatReader, BarcodeFormat, IScannerControls } from '@zxing/browser';
import { DecodeHintType } from '@zxing/library';
import { Camera, X, AlertCircle, Zap, RefreshCw, Upload, SwitchCamera } from 'lucide-react';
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
    gain.gain.setValueAtTime(0.25, ctx.currentTime);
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
  const [isStarting, setIsStarting] = React.useState(true);
  const [hasTorch, setHasTorch] = React.useState(false);
  const [isTorchOn, setIsTorchOn] = React.useState(false);
  const [cameras, setCameras] = React.useState<MediaDeviceInfo[]>([]);
  const [selectedCameraIndex, setSelectedCameraIndex] = React.useState(0);

  const videoRef = React.useRef<HTMLVideoElement | null>(null);
  const controlsRef = React.useRef<IScannerControls | null>(null);
  const streamRef = React.useRef<MediaStream | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const hasDetectedRef = React.useRef(false);

  // Stop scanner safely
  const stopScanner = React.useCallback(() => {
    if (controlsRef.current) {
      try {
        controlsRef.current.stop();
      } catch (e) {
        console.warn('Error stopping zxing controls:', e);
      }
      controlsRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch (_) {}
      });
      streamRef.current = null;
    }

    setIsTorchOn(false);
    setHasTorch(false);
  }, []);

  // Toggle senter / torch jika didukung kamera
  const handleToggleTorch = async () => {
    if (!streamRef.current || !hasTorch) return;
    try {
      const track = streamRef.current.getVideoTracks()[0];
      if (track) {
        const nextState = !isTorchOn;
        // @ts-expect-error torch capability
        await track.applyConstraints({ advanced: [{ torch: nextState }] });
        setIsTorchOn(nextState);
      }
    } catch (e) {
      console.warn('Failed to toggle torch:', e);
    }
  };

  // Switch camera (jika ada kamera macro/wide)
  const handleSwitchCamera = () => {
    if (cameras.length <= 1) return;
    stopScanner();
    setSelectedCameraIndex((prev) => (prev + 1) % cameras.length);
  };

  // Handle upload gambar barcode manual (berguna jika webcam laptop tidak bisa fokus jarak dekat)
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const hints = new Map();
      hints.set(DecodeHintType.POSSIBLE_FORMATS, [
        BarcodeFormat.EAN_13,
        BarcodeFormat.EAN_8,
        BarcodeFormat.CODE_128,
        BarcodeFormat.CODE_39,
        BarcodeFormat.UPC_A,
        BarcodeFormat.UPC_E,
        BarcodeFormat.QR_CODE,
      ]);
      hints.set(DecodeHintType.TRY_HARDER, true);

      const reader = new BrowserMultiFormatReader(hints);
      const imgUrl = URL.createObjectURL(file);
      const img = new Image();
      img.src = imgUrl;

      img.onload = async () => {
        try {
          // Cek via native BarcodeDetector jika ada
          if ('BarcodeDetector' in window) {
            try {
              // @ts-expect-error native BarcodeDetector
              const detector = new window.BarcodeDetector();
              const barcodes = await detector.detect(img);
              if (barcodes.length > 0) {
                playScanBeep();
                stopScanner();
                onScanSuccess(barcodes[0].rawValue);
                onClose();
                return;
              }
            } catch (_) {}
          }

          // Fallback via ZXing
          const result = await reader.decodeFromImageElement(img);
          if (result) {
            playScanBeep();
            stopScanner();
            onScanSuccess(result.getText());
            onClose();
          }
        } catch (readErr) {
          console.warn('Decode image error:', readErr);
          alert('Barcode tidak terbaca jelas pada foto tersebut. Pastikan foto fokus dan garis barcode terlihat tajam.');
        } finally {
          URL.revokeObjectURL(imgUrl);
        }
      };
    } catch (err) {
      console.error('File scan error:', err);
    }
  };

  React.useEffect(() => {
    if (!isOpen) {
      stopScanner();
      return;
    }

    let isMounted = true;
    hasDetectedRef.current = false;
    setIsStarting(true);
    setErrorMessage(null);

    const startScanner = async () => {
      try {
        // 1. Konfigurasi ZXing reader dengan TRY_HARDER = true (kunci deteksi barcode 1D)
        const hints = new Map();
        hints.set(DecodeHintType.POSSIBLE_FORMATS, [
          BarcodeFormat.EAN_13,
          BarcodeFormat.EAN_8,
          BarcodeFormat.CODE_128,
          BarcodeFormat.CODE_39,
          BarcodeFormat.UPC_A,
          BarcodeFormat.UPC_E,
          BarcodeFormat.QR_CODE,
        ]);
        hints.set(DecodeHintType.TRY_HARDER, true);

        const codeReader = new BrowserMultiFormatReader(hints, {
          delayBetweenScanAttempts: 80, // Pemindaian cepat tiap 80ms
        });

        // 2. Daftar perangkat kamera yang tersedia
        const devices = await BrowserMultiFormatReader.listVideoInputDevices();
        if (isMounted) {
          setCameras(devices);
        }

        // Prioritaskan kamera belakang (environment)
        let selectedDeviceId: string | undefined;
        if (devices.length > 0) {
          const backCamera = devices.find(
            (d) =>
              d.label.toLowerCase().includes('back') ||
              d.label.toLowerCase().includes('rear') ||
              d.label.toLowerCase().includes('environment')
          );
          selectedDeviceId = backCamera ? backCamera.deviceId : devices[selectedCameraIndex % devices.length].deviceId;
        }

        if (!videoRef.current || !isMounted) return;

        // 3. Mulai scanning langsung ke elemen <video> beresolusi tinggi (HD)
        const controls = await codeReader.decodeFromVideoDevice(
          selectedDeviceId,
          videoRef.current,
          (result, error) => {
            if (!isMounted || hasDetectedRef.current) return;

            if (result) {
              const text = result.getText();
              if (text && text.trim().length > 0) {
                hasDetectedRef.current = true;
                playScanBeep();
                if (navigator.vibrate) {
                  try {
                    navigator.vibrate(80);
                  } catch (_) {}
                }
                stopScanner();
                onScanSuccess(text.trim());
                onClose();
              }
            }

            if (error) {
              // Silent per-frame error
            }
          }
        );

        controlsRef.current = controls;

        // 4. Periksa track kamera & dukungan lampu senter
        if (videoRef.current && videoRef.current.srcObject) {
          const stream = videoRef.current.srcObject as MediaStream;
          streamRef.current = stream;
          const track = stream.getVideoTracks()[0];
          if (track) {
            try {
              const caps = track.getCapabilities?.();
              // @ts-expect-error torch capability check
              if (caps && caps.torch) {
                setHasTorch(true);
              }
            } catch (_) {}
          }
        }

        if (isMounted) {
          setIsStarting(false);
        }
      } catch (err: unknown) {
        if (!isMounted) return;
        console.error('Camera init error:', err);
        const msg =
          err instanceof Error
            ? err.message
            : 'Tidak dapat mengakses kamera. Pastikan izin kamera telah diberikan.';
        setErrorMessage(
          msg.includes('NotAllowedError') || msg.includes('Permission')
            ? 'Izin kamera ditolak. Silakan izinkan akses kamera di pengaturan browser Anda.'
            : 'Kamera tidak dapat diakses (pastikan menggunakan koneksi HTTPS atau localhost).'
        );
        setIsStarting(false);
      }
    };

    const timer = setTimeout(startScanner, 150);

    return () => {
      isMounted = false;
      clearTimeout(timer);
      stopScanner();
    };
  }, [isOpen, selectedCameraIndex, stopScanner, onScanSuccess, onClose]);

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

          <div className="flex items-center gap-1.5">
            {cameras.length > 1 && (
              <button
                type="button"
                onClick={handleSwitchCamera}
                className="p-1.5 rounded-full bg-zinc-800 text-zinc-300 hover:text-white transition-colors"
                title="Ganti Lensa Kamera"
              >
                <SwitchCamera className="w-4 h-4" />
              </button>
            )}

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
                stopScanner();
                onClose();
              }}
              className="p-1.5 rounded-full text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Video Viewport Container */}
        <div className="relative w-full bg-black min-h-[320px] max-h-[420px] flex items-center justify-center overflow-hidden">
          <video
            ref={videoRef}
            className="w-full h-full object-cover"
            autoPlay
            playsInline
            muted
          />

          {/* Visual Aiming Reticle (Garis Laser Merah) */}
          <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center p-4">
            <div className="w-[85%] max-w-[280px] h-36 border-2 border-blue-400/80 rounded-2xl relative flex items-center justify-center shadow-lg shadow-blue-500/10">
              {/* Pojok-pojok target focus */}
              <div className="absolute top-0 left-0 w-4 h-4 border-t-4 border-l-4 border-blue-400 -mt-1 -ml-1 rounded-tl-lg" />
              <div className="absolute top-0 right-0 w-4 h-4 border-t-4 border-r-4 border-blue-400 -mt-1 -mr-1 rounded-tr-lg" />
              <div className="absolute bottom-0 left-0 w-4 h-4 border-b-4 border-l-4 border-blue-400 -mb-1 -ml-1 rounded-bl-lg" />
              <div className="absolute bottom-0 right-0 w-4 h-4 border-b-4 border-r-4 border-blue-400 -mb-1 -mr-1 rounded-br-lg" />

              {/* Garis Laser Animasi */}
              <div className="w-full h-0.5 bg-gradient-to-r from-transparent via-red-500 to-transparent shadow-[0_0_10px_rgba(239,68,68,0.9)] animate-pulse" />
            </div>

            <span className="text-[11px] text-zinc-200 bg-black/75 px-3 py-1 rounded-full font-medium mt-3 backdrop-blur-xs">
              Arahkan garis merah melintang di barcode
            </span>
          </div>

          {/* Loading state saat kamera terbuka */}
          {isStarting && (
            <div className="absolute inset-0 bg-black/85 flex flex-col items-center justify-center text-zinc-300 gap-2">
              <RefreshCw className="w-7 h-7 text-blue-400 animate-spin" />
              <span className="text-xs font-medium">Membuka kamera...</span>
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
                stopScanner();
                onClose();
              }}
              className="text-white border-zinc-700 hover:bg-zinc-800 text-xs"
            >
              Tutup & Gunakan Pencarian Manual
            </Button>
          </div>
        )}

        {/* Footer info & Opsi Alternatif */}
        <div className="p-3 bg-zinc-900/95 border-t border-zinc-800 flex items-center justify-between text-xs">
          {/* Tombol Unggah Foto Barcode */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 text-zinc-300 hover:text-white font-medium bg-zinc-800 px-3 py-1.5 rounded-xl border border-zinc-700 active:scale-95 transition-all"
          >
            <Upload className="w-3.5 h-3.5 text-blue-400" />
            Pilih Foto Barcode
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileUpload}
          />

          <button
            type="button"
            onClick={() => {
              stopScanner();
              onClose();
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
