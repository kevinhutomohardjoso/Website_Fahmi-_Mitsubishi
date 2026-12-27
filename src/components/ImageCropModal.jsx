import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { compressImage } from '../lib/compressImage';

const ASPECT_OPTIONS = [
  { id: 'free', label: 'Asli', ratio: null },
  { id: '16:10', label: '16:10 (Mobil)', ratio: 16 / 10 },
  { id: '4:3', label: '4:3 (Galeri)', ratio: 4 / 3 },
  { id: '1:1', label: '1:1 (Profil)', ratio: 1 },
];

/**
 * Modal pratinjau & crop gambar live (WYSIWYG canvas) sebelum dikompres (~300 KB) dan diunggah.
 */
export default function ImageCropModal({ file, defaultAspect = 'free', forceJpeg = false, onCancel, onConfirm }) {
  const [loadedImg, setLoadedImg] = useState(null);
  const [aspectId, setAspectId] = useState(defaultAspect);
  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(50); // 0..100 %
  const [offsetY, setOffsetY] = useState(50); // 0..100 %
  const [processing, setProcessing] = useState(false);

  const previewCanvasRef = useRef(null);
  const dragRef = useRef({ active: false, startX: 0, startY: 0, initOX: 50, initOY: 50 });

  useEffect(() => {
    if (!file) return;
    let active = true;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      if (!active) return;
      setLoadedImg(img);
      setZoom(1);
      setOffsetX(50);
      setOffsetY(50);
      setAspectId(defaultAspect);
    };
    img.src = url;
    return () => {
      active = false;
      URL.revokeObjectURL(url);
    };
  }, [file, defaultAspect]);

  const activeAspect = ASPECT_OPTIONS.find((a) => a.id === aspectId) || ASPECT_OPTIONS[0];

  const computeCropRect = () => {
    if (!loadedImg) return { sx: 0, sy: 0, cropW: 1, cropH: 1, maxX: 0, maxY: 0 };
    const nw = loadedImg.naturalWidth || 1;
    const nh = loadedImg.naturalHeight || 1;
    const targetRatio = activeAspect.ratio || nw / nh;

    let baseW = nw;
    let baseH = nw / targetRatio;
    if (baseH > nh) {
      baseH = nh;
      baseW = nh * targetRatio;
    }

    const cropW = baseW / zoom;
    const cropH = baseH / zoom;
    const maxX = Math.max(0, nw - cropW);
    const maxY = Math.max(0, nh - cropH);
    const sx = (offsetX / 100) * maxX;
    const sy = (offsetY / 100) * maxY;

    return { sx, sy, cropW, cropH, maxX, maxY };
  };

  const { sx, sy, cropW, cropH, maxX, maxY } = computeCropRect();

  // Render live WYSIWYG crop preview onto canvas whenever settings change
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas || !loadedImg) return;
    const ratio = cropW / cropH || 1;
    const maxW = 520;
    const maxH = 300;
    let dw = maxW;
    let dh = dw / ratio;
    if (dh > maxH) {
      dh = maxH;
      dw = dh * ratio;
    }
    const cw = Math.max(1, Math.round(dw));
    const ch = Math.max(1, Math.round(dh));
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
    }
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, cw, ch);
    ctx.drawImage(loadedImg, sx, sy, cropW, cropH, 0, 0, cw, ch);
  }, [loadedImg, sx, sy, cropW, cropH]);

  if (!file) return null;

  const handlePointerDown = (e) => {
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      initOX: offsetX,
      initOY: offsetY,
    };
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setOffsetX(Math.min(100, Math.max(0, dragRef.current.initOX - dx * 0.35)));
    setOffsetY(Math.min(100, Math.max(0, dragRef.current.initOY - dy * 0.35)));
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const handleConfirm = async () => {
    if (!loadedImg) return;
    setProcessing(true);
    try {
      const maxOut = 1600;
      let outW = Math.round(cropW);
      let outH = Math.round(cropH);
      if (outW > maxOut || outH > maxOut) {
        const scale = Math.min(maxOut / outW, maxOut / outH);
        outW = Math.round(outW * scale);
        outH = Math.round(outH * scale);
      }

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, outW);
      canvas.height = Math.max(1, outH);
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(loadedImg, sx, sy, cropW, cropH, 0, 0, outW, outH);

      const keepAlpha = !forceJpeg && (file.type === 'image/png' || file.type === 'image/webp');
      const outMime = keepAlpha ? 'image/png' : 'image/jpeg';
      const outExt = keepAlpha ? 'png' : 'jpg';
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, outMime, 0.92));
      const baseName = (file.name || 'foto').replace(/\.[^.]+$/, '');
      const croppedFile = new File([blob], `${baseName}.${outExt}`, { type: outMime });
      const compressed = await compressImage(croppedFile);
      await onConfirm(compressed);
    } finally {
      setProcessing(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] bg-black/80 p-3 sm:p-4 flex items-center justify-center"
      role="dialog"
      aria-modal="true"
      onClick={onCancel}
    >
      <div
        className="bg-bg border border-outline rounded-xl max-w-2xl w-full overflow-hidden shadow-2xl flex flex-col max-h-[92vh] animate-page-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-2.5 border-b border-outline flex items-center justify-between">
          <div>
            <h3 className="font-title text-[14px] font-semibold text-on-bg">Pratinjau &amp; Sesuaikan Crop Gambar</h3>
            <p className="text-[11px] text-muted">Hasil pratinjau di bawah adalah hasil akhir yang akan diunggah (~300 KB).</p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Batal"
            className="w-8 h-8 rounded-lg bg-surface border border-outline text-on-surface flex items-center justify-center hover:border-primary"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>
          </button>
        </div>

        <div className="p-4 bg-surface flex flex-col gap-3 overflow-y-auto">
          {/* Live WYSIWYG Cropped Preview Canvas */}
          <div className="w-full min-h-[200px] bg-black/90 rounded-lg border border-outline p-2 flex items-center justify-center">
            {loadedImg ? (
              <canvas
                ref={previewCanvasRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerLeave={handlePointerUp}
                className="max-w-full max-h-[300px] rounded border-2 border-primary select-none touch-none cursor-grab active:cursor-grabbing"
              />
            ) : (
              <span className="text-[12px] text-muted">Memuat pratinjau...</span>
            )}
          </div>

          {/* Aspect Ratio Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11.5px] font-semibold uppercase tracking-wide text-primary">Rasio Crop:</span>
            <div className="flex flex-wrap gap-1">
              {ASPECT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAspectId(opt.id)}
                  className={`h-7 px-2.5 rounded-[6px] border text-[11.5px] font-semibold transition-colors ${
                    aspectId === opt.id
                      ? 'bg-primary border-primary text-on-primary'
                      : 'bg-bg border-outline text-on-bg hover:border-primary'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Zoom & Position Sliders */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-bg border border-outline rounded-lg p-2.5">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-semibold text-muted">Zoom ({zoom.toFixed(1)}x)</span>
              <input
                type="range"
                min="1"
                max="3"
                step="0.05"
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="accent-primary"
              />
            </label>
            <label className={`flex flex-col gap-1 ${maxX < 1 ? 'opacity-50' : ''}`}>
              <span className="text-[11px] font-semibold text-muted">Geser Horizontal</span>
              <input
                type="range"
                min="0"
                max="100"
                disabled={maxX < 1}
                value={offsetX}
                onChange={(e) => setOffsetX(Number(e.target.value))}
                className="accent-primary"
              />
            </label>
            <label className={`flex flex-col gap-1 ${maxY < 1 ? 'opacity-50' : ''}`}>
              <span className="text-[11px] font-semibold text-muted">Geser Vertikal</span>
              <input
                type="range"
                min="0"
                max="100"
                disabled={maxY < 1}
                value={offsetY}
                onChange={(e) => setOffsetY(Number(e.target.value))}
                className="accent-primary"
              />
            </label>
          </div>
        </div>

        <div className="px-4 py-2.5 border-t border-outline flex items-center justify-end gap-2 bg-bg">
          <button
            type="button"
            onClick={onCancel}
            className="h-8 px-3.5 rounded-[8px] bg-surface border border-outline text-on-surface text-[12px] font-semibold hover:border-primary"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={processing || !loadedImg}
            className="h-8 px-4 rounded-[8px] bg-primary text-on-primary text-[12px] font-semibold hover:bg-primary-dark disabled:opacity-60"
          >
            {processing ? 'Memproses...' : 'Pakai & Simpan Gambar'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
