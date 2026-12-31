export interface OptimizedImage {
  filename: string;
  dataBase64: string;
  previewUrl: string;
  width: number;
  height: number;
}

export function sanitizeBaseName(name: string): string {
  const withoutExt = name.replace(/\.[^.]+$/, '');
  const cleaned = withoutExt
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return cleaned || 'photo';
}

function loadImageElement(file: File): Promise<{ img: HTMLImageElement; objectUrl: string }> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ img, objectUrl });
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`Unable to read image "${file.name}"`));
    };
    img.src = objectUrl;
  });
}

/**
 * Resizes large uploaded photos to a presentation-friendly resolution (`maxDim` = 1800px)
 * and exports clean JPEG (preserving PNG if original is PNG and <= 1.2 MB).
 */
export async function optimizeImageFile(
  file: File,
  preferredBaseName?: string,
  maxDim = 1800,
  quality = 0.86
): Promise<OptimizedImage> {
  const { img, objectUrl } = await loadImageElement(file);
  try {
    const natW = img.naturalWidth || img.width;
    const natH = img.naturalHeight || img.height;
    const scale = Math.min(1, maxDim / Math.max(natW, natH));
    const targetW = Math.max(1, Math.round(natW * scale));
    const targetH = Math.max(1, Math.round(natH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const keepPng = file.type === 'image/png' && file.size <= 1_200_000 && scale === 1;
    const ext = keepPng ? 'png' : 'jpg';
    const dataUrl = keepPng ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', quality);
    const base = sanitizeBaseName(preferredBaseName ?? file.name);

    return {
      filename: `${base}.${ext}`,
      dataBase64: dataUrl,
      previewUrl: dataUrl,
      width: targetW,
      height: targetH,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
