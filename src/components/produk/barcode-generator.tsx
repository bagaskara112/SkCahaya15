'use client';

import * as React from 'react';
import JsBarcode from 'jsbarcode';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface BarcodeGeneratorProps {
  value: string;
  width?: number;
  height?: number;
  showDownloadButton?: boolean;
}

export function BarcodeGenerator({
  value,
  width = 2,
  height = 70,
  showDownloadButton = true,
}: BarcodeGeneratorProps) {
  const svgRef = React.useRef<SVGSVGElement | null>(null);

  React.useEffect(() => {
    if (svgRef.current && value) {
      try {
        JsBarcode(svgRef.current, value, {
          format: 'CODE128',
          width: width,
          height: height,
          displayValue: true, // Tampilkan nomor kode barcode di bawah garis barcode
          fontSize: 14,
          fontOptions: 'bold',
          font: 'monospace',
          textMargin: 4,
          background: '#ffffff',
          lineColor: '#000000',
        });
      } catch (e) {
        console.error('Failed to generate barcode', e);
      }
    }
  }, [value, width, height]);

  const handleDownloadImage = () => {
    if (!svgRef.current) return;

    // Convert SVG to clean Canvas and download as PNG
    // Sesuai PRD: "Output hanya berupa gambar barcode tanpa nama, harga, atau teks tambahan pada label"
    const svgElement = svgRef.current;
    const svgData = new XMLSerializer().serializeToString(svgElement);
    const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const URL = window.URL || window.webkitURL || window;
    const blobURL = URL.createObjectURL(svgBlob);

    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      // Padding
      canvas.width = image.width + 40;
      canvas.height = image.height + 40;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 20, 20);

      const pngUrl = canvas.toDataURL('image/png');
      const downloadLink = document.createElement('a');
      downloadLink.href = pngUrl;
      downloadLink.download = `barcode-${value}.png`;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
    };
    image.src = blobURL;
  };

  return (
    <div className="flex flex-col items-center gap-2 p-3 bg-white rounded-xl border border-zinc-200">
      <div className="overflow-x-auto max-w-full py-1">
        <svg ref={svgRef} />
      </div>

      {showDownloadButton && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleDownloadImage}
          className="text-xs gap-1.5"
        >
          <Download className="w-3.5 h-3.5 text-zinc-600" />
          Unduh Gambar Barcode
        </Button>
      )}
    </div>
  );
}
