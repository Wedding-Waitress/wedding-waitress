import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useGuestVerification } from './useGuestVerification';

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc } }));
vi.mock('@/contexts/GuestExperiencePreviewContext', () => ({ useGuestExperiencePreview: () => null }));

const token = 'a'.repeat(64);
const key = 'ww-guest-verification:fixture';
const fixture = () => ({ event_id: 'fixture', session: token, expires_at: new Date(Date.now() + 3600_000).toISOString() });
const temporary = { data: null, error: { message: 'Failed to fetch' }, status: 0 };
const clock = () => ({ data: { phase: 'invitation', server_now: new Date().toISOString(), cutoff: new Date(Date.now() + 7200_000).toISOString(), event_timezone: 'Australia/Melbourne' }, error: null });
const party = { data: { guests: [{ id: 'synthetic' }] }, error: null };

beforeEach(() => {
  localStorage.clear();
  rpc.mockReset().mockImplementation(async name => name === 'qr_guest_app_clock' ? clock() : party);
});
afterEach(cleanup);

it('keeps a confirmed session across transient party and clock refresh failures', async () => {
  const { result } = renderHook(() => useGuestVerification('fixture'));
  await waitFor(() => expect(result.current.phase).toBe('invitation'));
  await act(async () => { expect(await result.current.accept(fixture())).toBe(true); });
  expect(result.current.verifiedFor('synthetic')).toBe(true);
  rpc.mockResolvedValue(temporary);
  await act(async () => { expect(await result.current.refresh()).toBe(false); });
  await act(async () => document.dispatchEvent(new Event('visibilitychange')));
  expect(result.current.verifiedFor('synthetic')).toBe(true);
  expect(result.current.verifiedFor('other')).toBe(false);
  expect(localStorage.getItem(key)).toContain(token);
  rpc.mockResolvedValue({ data: null, error: null, status: 200 });
  await act(async () => { expect(await result.current.refresh()).toBe(false); });
  expect(result.current.token).toBeUndefined();
  expect(result.current.verifiedFor('synthetic')).toBe(false);
  expect(localStorage.getItem(key)).toBeNull();
});

it('does not grant access during a transport failure while checking a new or stored token', async () => {
  const saved = fixture();
  localStorage.setItem(key, JSON.stringify({ token, expiresAt: Date.parse(saved.expires_at) }));
  rpc.mockImplementation(async name => name === 'qr_guest_app_clock' ? clock() : temporary);
  const { result } = renderHook(() => useGuestVerification('fixture'));
  await waitFor(() => expect(result.current.phase).toBe('invitation'));
  await act(async () => { expect(await result.current.accept(saved)).toBe(false); });
  expect(result.current.verifiedFor('synthetic')).toBe(false);
  expect(result.current.token).toBeUndefined();
  expect(localStorage.getItem(key)).toContain(token);
});

it('clears a previously verified session on an explicit denial', async () => {
  const { result } = renderHook(() => useGuestVerification('fixture'));
  await waitFor(() => expect(result.current.phase).toBe('invitation'));
  await act(async () => { expect(await result.current.accept(fixture())).toBe(true); });
  rpc.mockResolvedValue({ data: null, error: { code: '42501' }, status: 403 });
  await act(async () => { expect(await result.current.refresh()).toBe(false); });
  expect(result.current.token).toBeUndefined();
  expect(localStorage.getItem(key)).toBeNull();
});
