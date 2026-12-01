/**
 * Shrinks a photo in the browser before upload: phone photos are often 4-10MB,
 * which is slow on mobile data and wasteful to store. Output: JPEG, max 1400px.
 */
export async function resizeImage(file, { maxSize = 1400, quality = 0.82 } = {}) {
  if (!file || !file.type.startsWith('image/')) return file;
  try {
    const bitmap = await loadBitmap(file);
    const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    canvas.getContext('2d').drawImage(bitmap, 0, 0, width, height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
    if (!blob) return file;
    return new File([blob], 'sufgania.jpg', { type: 'image/jpeg' });
  } catch {
    // e.g. HEIC on a browser that can't decode it - upload the original
    return file;
  }
}

async function loadBitmap(file) {
  if ('createImageBitmap' in window) {
    try {
      return await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch { /* fall through */ }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
