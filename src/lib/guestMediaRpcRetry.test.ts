import { afterEach, expect, it, vi } from 'vitest';
import { guestMediaRpcRetry } from './guestMediaRpcRetry';
afterEach(() => vi.useRealTimers());
it('recovers a temporary database failure using the same idempotent request', async () => {
  vi.useFakeTimers();
  const task = vi.fn().mockResolvedValueOnce({ error: { code: '40001' } }).mockRejectedValueOnce(new TypeError('Failed to fetch')).mockResolvedValue({ data: true });
  const response = guestMediaRpcRetry(task);
  await vi.runAllTimersAsync();
  expect(await response).toEqual({ data: true });
  expect(task).toHaveBeenCalledTimes(3);
});
it.each([{ data: false }, { error: { code: '42501', status: 403 } }, { error: { code: 'P0001', message: 'Video too large' } }])('does not repeat a definitive response', async response => {
  const task = vi.fn().mockResolvedValue(response);
  expect(await guestMediaRpcRetry(task)).toEqual(response);
  expect(task).toHaveBeenCalledTimes(1);
});
it('bounds retries after repeated server failures', async () => {
  vi.useFakeTimers();
  const task = vi.fn().mockResolvedValue({ error: { status: 503 } });
  const response = guestMediaRpcRetry(task);
  await vi.runAllTimersAsync();
  expect(await response).toEqual({ error: { status: 503 } });
  expect(task).toHaveBeenCalledTimes(3);
});
