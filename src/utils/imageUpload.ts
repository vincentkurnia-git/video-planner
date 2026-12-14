/**
 * Reads a user-selected or dropped image File and returns a compact data URL suitable
 * for smooth canvas rendering and IndexedDB persistence.
 */
export async function readImageFileAsDataUrl(
  file: File,
  maxDimension = 1280
): Promise<{ dataUrl: string; name: string }> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please select a valid image file (PNG, JPG, WebP, or GIF).');
  }

  const cleanName = file.name.replace(/\.[^/.]+$/, '') || 'Reference Image';

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read image data.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  // Preserve SVGs, animated GIFs, or small files directly without re-encoding
  if (file.type === 'image/svg+xml' || file.type === 'image/gif' || file.size < 260_000) {
    return { dataUrl: rawDataUrl, name: cleanName };
  }

  // Downscale very large photos cleanly so IndexedDB stays fast
  try {
    const resized = await new Promise<string>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const largest = Math.max(img.naturalWidth, img.naturalHeight);
        if (!largest || largest <= maxDimension) {
          resolve(rawDataUrl);
          return;
        }
        const scale = maxDimension / largest;
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(outputType, 0.86));
      };
      img.onerror = () => reject(new Error('Image decode fallback'));
      img.src = rawDataUrl;
    });
    return { dataUrl: resized, name: cleanName };
  } catch {
    return { dataUrl: rawDataUrl, name: cleanName };
  }
}
