import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const api = vi.hoisted(() => ({ rpc: vi.fn(), transfer: vi.fn(), session: vi.fn(), options: [] as any[] }));
vi.mock('@/integrations/supabase/client', () => ({
  SUPABASE_URL: 'https://example.supabase.co', SUPABASE_PUBLISHABLE_KEY: 'public',
  supabase: { rpc: api.rpc, auth: { getSession: api.session } },
}));
vi.mock('tus-js-client', () => ({ Upload: class {
  constructor(_file: File, public options: any) { api.options.push(options); }
  findPreviousUploads() { return Promise.resolve([]); }
  start() { Promise.resolve().then(() => api.transfer()).then(() => this.options.onSuccess(), error => this.options.onError(error)); }
} }));
import { useGuestbookUpload } from './useGuestbookUpload';
const opts = { token: 'event', kind: 'video' as const, mime: 'video/webm', durationSec: 10, uploaderName: 'Guest', filename: 'message.webm' };
beforeEach(() => {
  api.options.length = 0; api.rpc.mockReset(); api.transfer.mockReset(); api.session.mockReset().mockResolvedValue({ data: {} });
  api.rpc.mockImplementation(async name => name === 'register_event_guestbook_upload'
    ? { data: [{ item_id: 'item', storage_path: 'event/item', upload_token: 'secret' }] } : { data: true });
});
afterEach(() => vi.useRealTimers());
it('retries finalisation alone after an uncertain save without failing or duplicating the recording', async () => {
  const normal = api.rpc.getMockImplementation()!;
  let failed = false;
  api.rpc.mockImplementation(async (name, args) => {
    if (name === 'finalize_event_media_upload' && !failed) { failed = true; return { error: { code: 'UNKNOWN' } }; }
    return normal(name, args);
  });
  const { result } = renderHook(() => useGuestbookUpload());
  const blob = new Blob(['recording']);
  let first: any;
  await act(async () => { first = await result.current.upload(blob, opts); });
  expect(first).toBeNull();
  let second: any;
  await act(async () => { second = await result.current.upload(blob, { ...opts, filename: 'retry.webm' }); });
  expect(second).toEqual({ itemId: 'item', deleteToken: 'secret' });
  expect(api.transfer).toHaveBeenCalledTimes(1);
  expect(api.rpc.mock.calls.filter(([name]) => name === 'register_event_guestbook_upload')).toHaveLength(1);
  expect(api.rpc.mock.calls.some(([name]) => name === 'fail_event_media_upload')).toBe(false);
});
it('keeps the storage fingerprint and authorization correct across retried requests', async () => {
  const { result } = renderHook(() => useGuestbookUpload());
  await act(async () => { await result.current.upload(new Blob(['recording']), opts); });
  const options = api.options[0];
  expect(options.endpoint).toBe('https://example.storage.supabase.co/storage/v1/upload/resumable');
  expect(await options.fingerprint()).toBe('guestbook:event/item');
  expect(options.headers.authorization).toBeUndefined();
  const setHeader = vi.fn();
  await options.onBeforeRequest({ setHeader });
  api.session.mockResolvedValue({ data: { session: { access_token: 'refreshed' } } });
  await options.onBeforeRequest({ setHeader });
  expect(setHeader.mock.calls).toEqual([['authorization', 'Bearer public'], ['authorization', 'Bearer refreshed']]);
});
it('resumes a failed transfer using its original registration', async () => {
  api.transfer.mockRejectedValueOnce(new Error('interrupted')).mockResolvedValue(undefined);
  const { result } = renderHook(() => useGuestbookUpload());
  const blob = new Blob(['recording']);
  await act(async () => { await result.current.upload(blob, opts); });
  await act(async () => { await result.current.upload(blob, opts); });
  expect(api.transfer).toHaveBeenCalledTimes(2);
  expect(api.rpc.mock.calls.filter(([name]) => name === 'register_event_guestbook_upload')).toHaveLength(1);
});
