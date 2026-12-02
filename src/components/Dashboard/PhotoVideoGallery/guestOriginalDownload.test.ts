import { afterEach, expect, it, vi } from 'vitest';
import { downloadGuestOriginal as downloadSignedUrl } from './guestOriginalDownload';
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
  expect(link.target).toBe('gallery-original-download');
  expect(document.querySelector('iframe[data-gallery-download]')).toBeTruthy();
  expect(link.isConnected).toBe(false);
  expect(fetch).not.toHaveBeenCalled();
});
it('keeps other original endpoints inside the attachment frame without opening a blank tab', async () => {
  const fetch = vi.fn(); vi.stubGlobal('fetch', fetch);
  const open = vi.spyOn(window, 'open').mockImplementation(() => null);
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function () { expect(this.target).toBe('gallery-original-download'); });
  await downloadSignedUrl('https://example.invalid/media', 'photo.jpg');
  expect(open).not.toHaveBeenCalled(); expect(fetch).not.toHaveBeenCalled();
});

it('requests an attachment from the authorized video-wishes proxy without exposing a raw storage URL',async()=>{
 let link!:HTMLAnchorElement;vi.spyOn(HTMLAnchorElement.prototype,'click').mockImplementation(function(){link=this;});
 await downloadSignedUrl('https://example.supabase.co/functions/v1/video-wishes-media?access=private-grant','original.mov');
 const url=new URL(link.href);expect(url.searchParams.get('access')).toBe('private-grant');expect(url.searchParams.get('download')).toBe('original.mov');expect(link.target).not.toBe('_blank');
});
