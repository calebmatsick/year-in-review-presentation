import type { FinancialReviewConfig } from '../data/schema';
import { serializeDeckToTs } from './serializeDeck';

export interface UploadedPhotoEntry {
  filename: string;
  src: string;
}

export async function checkLocalEditorAvailable(): Promise<boolean> {
  try {
    const res = await fetch('/__editor/status', { cache: 'no-store' });
    if (!res.ok) return false;
    const data = (await res.json()) as { ok?: boolean };
    return Boolean(data.ok);
  } catch {
    return false;
  }
}

export async function listPersonalPhotos(deckId: string): Promise<UploadedPhotoEntry[]> {
  try {
    const res = await fetch(`/__editor/photos?deckId=${encodeURIComponent(deckId)}`, {
      cache: 'no-store',
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { ok?: boolean; photos?: UploadedPhotoEntry[] };
    return data.ok && Array.isArray(data.photos) ? data.photos : [];
  } catch {
    return [];
  }
}

export async function saveDeckToDisk(
  deckId: string,
  config: FinancialReviewConfig
): Promise<{ ok: boolean; path?: string; error?: string }> {
  const source = serializeDeckToTs({ ...config, id: deckId });
  const res = await fetch('/__editor/save-deck', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ deckId, source }),
  });
  return (await res.json()) as { ok: boolean; path?: string; error?: string };
}

export async function uploadPhotoToDisk(
  deckId: string,
  filename: string,
  dataBase64: string
): Promise<{ ok: boolean; src?: string; filename?: string; error?: string }> {
  const res = await fetch('/__editor/upload-photo', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ deckId, filename, dataBase64 }),
  });
  return (await res.json()) as { ok: boolean; src?: string; filename?: string; error?: string };
}

export function downloadDeckTs(config: FinancialReviewConfig): void {
  const source = serializeDeckToTs(config);
  const blob = new Blob([source], { type: 'text/typescript;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${config.id}.ts`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
