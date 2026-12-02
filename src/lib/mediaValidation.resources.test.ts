import { afterEach, expect, it, vi } from 'vitest';
import { getVideoDurationSec, validateFile } from './mediaValidation';
const limits = { max_photo_bytes: 25 * 1024 ** 2, max_video_bytes: 2 * 1024 ** 3, max_video_duration_sec: 300, allowed_photo_mimes: ['image/jpeg'], allowed_video_mimes: ['video/quicktime'] };
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });
function metadata(duration: number) {
  const create = document.createElement.bind(document);
  const videos: HTMLVideoElement[] = [];
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:video');
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  vi.spyOn(document, 'createElement').mockImplementation(((tag: string) => {
    const element = create(tag);
    if (tag === 'video') {
      videos.push(element as HTMLVideoElement);
      Object.defineProperty(element, 'duration', { value: duration });
      queueMicrotask(() => element.dispatchEvent(new Event('loadedmetadata')));
    }
    return element;
  }) as any);
  return videos;
}
it.each([[210, true], [300.1, false], [301, false]])('accepts an 822 MB phone video only within five minutes (%s seconds)', async (duration, accepted) => {
  const videos = metadata(duration);
  const file = new File(['fixture'], 'phone.mov', { type: 'video/quicktime' });
  Object.defineProperty(file, 'size', { value: Math.round(822.1 * 1024 ** 2) });
  const result = await validateFile(file, limits);
  expect(result.ok).toBe(accepted);
  expect(videos[0].hasAttribute('src')).toBe(false);
  expect(HTMLMediaElement.prototype.load).toHaveBeenCalledTimes(1);
  expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:video');
});
it('releases a metadata decoder and timer when a phone cannot read the format', async () => {
  vi.useFakeTimers();
  metadata(Infinity);
  const duration = getVideoDurationSec(new File(['fixture'], 'phone.mov'));
  expect(await duration).toBeNull();
  expect(vi.getTimerCount()).toBe(0);
  expect(URL.revokeObjectURL).toHaveBeenCalledTimes(1);
});
it('continues accepting a 2.8 MB JPEG', async () => {
  const file = new File(['fixture'], 'photo.jpeg', { type: 'image/jpeg' });
  Object.defineProperty(file, 'size', { value: Math.round(2.8 * 1024 ** 2) });
  expect((await validateFile(file, limits)).ok).toBe(true);
});
it('does not let an unreadable video duration bypass the five-minute limit', async () => {
  metadata(Infinity);
  const result = await validateFile(new File(['fixture'], 'phone.mov', { type: 'video/quicktime' }), limits);
  expect(result.ok).toBe(false);
  expect(result.reason).toBe('file_unreadable');
});
it.each([[2 * 1024 ** 3, true], [2 * 1024 ** 3 + 1, false]])('checks the exact video byte boundary (%s bytes)', async (size, accepted) => {
  metadata(210);
  const file = new File(['fixture'], 'phone.mov', { type: 'video/quicktime' });
  Object.defineProperty(file, 'size', { value: size });
  expect((await validateFile(file, limits)).ok).toBe(accepted);
});
