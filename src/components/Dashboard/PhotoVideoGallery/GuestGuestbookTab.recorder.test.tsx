import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useRecorder } from './GuestGuestbookTab';
vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));
vi.mock('@/hooks/useGuestbookUpload', () => ({ useGuestbookUpload: () => ({}) }));
let recorders: FakeRecorder[];
class FakeRecorder {
  static isTypeSupported() { return true; }
  state = 'inactive'; mimeType = 'video/webm'; onstop: null | (() => void) = null;
  ondataavailable: null | ((event: { data: Blob }) => void) = null;
  constructor() { recorders.push(this); }
  start() { this.state = 'recording'; }
  stop() {
    this.state = 'inactive';
    queueMicrotask(() => { this.ondataavailable?.({ data: new Blob(['recorded']) }); this.onstop?.(); });
  }
}
const stopTrack = vi.fn();
const getUserMedia = vi.fn();
const stream = { getTracks: () => [{ stop: stopTrack }] } as unknown as MediaStream;
const error = vi.fn();
beforeEach(() => {
  recorders = []; stopTrack.mockReset(); error.mockReset();
  getUserMedia.mockReset().mockResolvedValue(stream);
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia } });
  vi.stubGlobal('MediaRecorder', FakeRecorder);
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:recording');
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
it('prevents duplicate permission requests and releases a camera that resolves after unmount', async () => {
  let resolve!: (stream: MediaStream) => void;
  getUserMedia.mockImplementation(() => new Promise(done => { resolve = done; }));
  const view = renderHook(() => useRecorder('video', error));
  let pending!: Promise<void>;
  act(() => { pending = view.result.current.start(); void view.result.current.start(); });
  expect(getUserMedia).toHaveBeenCalledTimes(1);
  view.unmount();
  await act(async () => { resolve(stream); await pending; });
  expect(stopTrack).toHaveBeenCalledTimes(1);
});
it('cancels a recording without a late stop event reviving its review or timer', async () => {
  vi.useFakeTimers();
  const { result } = renderHook(() => useRecorder('audio', error));
  await act(() => result.current.start());
  act(() => result.current.record());
  act(() => result.current.discard());
  await act(() => vi.advanceTimersByTimeAsync(65000));
  expect(result.current.phase).toBe('idle');
  expect(result.current.url).toBeNull();
  expect(result.current.seconds).toBe(0);
  expect(stopTrack).toHaveBeenCalled();
});
it('stops at sixty seconds, keeps a playable review and releases the recording URL on unmount', async () => {
  vi.useFakeTimers();
  const view = renderHook(() => useRecorder('video', error));
  await act(() => view.result.current.start());
  act(() => view.result.current.record());
  await act(() => vi.advanceTimersByTimeAsync(60000));
  expect(view.result.current.phase).toBe('review');
  expect(view.result.current.blob?.size).toBeGreaterThan(0);
  expect(view.result.current.seconds).toBe(60);
  expect(stopTrack).toHaveBeenCalledTimes(1);
  view.unmount();
  expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:recording');
});
it('preserves a recording for review when leaving the guestbook tab', async () => {
  const { result } = renderHook(() => useRecorder('video', error));
  await act(() => result.current.start());
  act(() => result.current.record());
  await act(async () => result.current.suspend());
  expect(result.current.phase).toBe('review');
  expect(result.current.stream).toBeNull();
  act(() => result.current.suspend());
  expect(result.current.url).toBe('blob:recording');
});
