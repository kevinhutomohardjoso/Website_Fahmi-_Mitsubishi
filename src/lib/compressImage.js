/**
 * Kompres foto di browser sebelum diunggah ke Supabase Storage (~300 KB).
 * Mempertahankan transparansi (PNG / WebP) untuk logo & gambar transparan.
 */
export async function compressImage(file, targetBytes = 300 * 1024, maxDim = 1600) {
  if (!file || !file.type.startsWith('image/')) return file;
  const keepAlpha = file.type === 'image/png' || file.type === 'image/webp' || file.type === 'image/gif';
  if (file.size <= targetBytes) return file;

  const bitmap = await createImageBitmap(file);
  let width = bitmap.width;
  let height = bitmap.height;

  if (width > maxDim || height > maxDim) {
    const ratio = Math.min(maxDim / width, maxDim / height);
    width = Math.round(width * ratio);
    height = Math.round(height * ratio);
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const outMime = keepAlpha ? 'image/webp' : 'image/jpeg';
  const outExt = keepAlpha ? 'webp' : 'jpg';

  let quality = 0.9;
  let blob = await canvasToBlob(canvas, outMime, quality);

  while (blob && blob.size > targetBytes && quality > 0.35) {
    quality -= 0.1;
    blob = await canvasToBlob(canvas, outMime, quality);
  }

  if (!blob) return file;
  const baseName = (file.name || 'foto').replace(/\.[^.]+$/, '');
  return new File([blob], `${baseName}.${outExt}`, { type: outMime });
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve) => {
    canvas.toBlob((b) => resolve(b), type, quality);
  });
}
