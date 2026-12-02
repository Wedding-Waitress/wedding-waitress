// Shared file helpers for the Photo & Video Sharing dashboard grid + lightbox.
import type { GalleryItem } from '@/hooks/useEventMediaGallery';
import { sharedMediaFilename } from '@/lib/sharedPhotoFilename';
import { guestbookRecordingFilename } from '@/lib/audioGuestbookFilename';
import { photoBoothFilename } from '@/lib/photoBoothFilename';

export async function downloadSignedUrl(url: string, filenameHint: string) {
  // Signed Storage supports Content-Disposition through its download query.
  // Let the browser stream large originals instead of buffering up to 2 GiB in JS.
  try {
    const signed = new URL(url);
    if (signed.protocol === 'https:' && signed.pathname.startsWith('/storage/v1/object/sign/')) {
      signed.searchParams.set('download', filenameHint || 'download');
      const anchor = document.createElement('a');
      anchor.href = signed.toString();
      anchor.download = filenameHint || 'download';
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      return;
    }
  } catch { /* Preserve the existing fallback for other media endpoints. */ }
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error('Download unavailable');
    const blob = await res.blob();
    const objUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objUrl;
    a.download = filenameHint || 'download';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(objUrl), 1000);
  } catch {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}

export function filenameFor(item: GalleryItem, eventName?: string | null): string {
  // Shared photos and shared videos use the numbered "00001-Event-Name.ext" scheme.
  const shared = sharedMediaFilename(item as any, eventName);
  if (shared) return shared;

  // Private Audio Guestbook recordings use "00001-Event-Name-Audio.ext".
  const recording = guestbookRecordingFilename(item as any, eventName);
  if (recording) return recording;

  // Digital Photo Booth captures + strips use "00001-Event-Name-Photo-Booth.ext".
  const booth = photoBoothFilename(item as any, eventName);
  if (booth) return booth;

  const ext = (item.storage_path.split('.').pop() || (item.kind === 'video' ? 'mp4' : 'jpg')).split('?')[0];
  const who = (item.uploader_name || 'guest').replace(/[^a-z0-9-_ ]/gi, '').trim().replace(/\s+/g, '_') || 'guest';
  return `${who}-${item.id.slice(0, 8)}.${ext}`;
}
