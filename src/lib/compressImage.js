/**
 * Kompres foto di browser sebelum diunggah ke Supabase Storage (~300 KB).
 */
export async function compressImage(file, targetBytes = 300 * 1024, maxDim = 1600) {
  if (!file || !file.type.startsWith('image/')) return file;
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
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  let quality = 0.86;
  let blob = await canvasToBlob(canvas, 'image/jpeg', quality);

  while (blob && blob.size > targetBytes && quality > 0.35) {
    quality -= 0.1;
    blob = await canvasToBlob(canvas, 'image/jpeg', quality);
  }

  if (!blob) return file;
  const baseName = (file.name || 'foto').replace(/\.[^.]+$/, '');
  return new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' });
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve) => {
    canvas.toBlob((b) => resolve(b), type, quality);
  });
}
