import { afterEach, expect, it, vi } from 'vitest';
import { downloadSignedUrl } from './galleryFile';
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });
it('streams a signed original without fetching or buffering its bytes in JavaScript', async () => {
  const fetch = vi.fn(); vi.stubGlobal('fetch', fetch);
  let link!: HTMLAnchorElement;
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function () { link = this; });
  await downloadSignedUrl('https://example.supabase.co/storage/v1/object/sign/event-media/original.mov?token=signed', 'Original video.mov');
  const url = new URL(link.href);
  expect(url.pathname).toBe('/storage/v1/object/sign/event-media/original.mov');
  expect(url.searchParams.get('token')).toBe('signed');
  expect(url.searchParams.get('download')).toBe('Original video.mov');
  expect(link.target).toBe('_blank');
  expect(link.isConnected).toBe(false);
  expect(fetch).not.toHaveBeenCalled();
});
it('does not save an HTTP error body as a photo', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, blob: vi.fn() }));
  const open = vi.spyOn(window, 'open').mockImplementation(() => null);
  await downloadSignedUrl('https://example.invalid/media', 'photo.jpg');
  expect(open).toHaveBeenCalledWith('https://example.invalid/media', '_blank', 'noopener,noreferrer');
});
