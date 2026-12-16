import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { GuestBrowseGallery } from './GuestBrowseGallery';
const api = vi.hoisted(() => ({ invoke: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {
  functions: { invoke: api.invoke }, auth: {
    getUser: async () => ({ data: { user: null } }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
  },
} }));
const photo = (id: string, url = id + '.jpg') => ({ id, kind: 'photo', source_category: 'guest_upload', mime_type: 'image/jpeg', signed_url: url, caption: id });
const props = { token: 'test', accent: '#ad8b4e', theme: { isDark: true, textClass: '', mutedClass: '' } as any };
beforeEach(() => { api.invoke.mockReset().mockResolvedValue({ data: { items: [photo('first'), photo('second')], ttl: 600 } }); });
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });
it('keeps the selected memory and playback URL when a new upload arrives during refresh', async () => {
  const view = render(<GuestBrowseGallery {...props} />);
  await screen.findByText('2 memories shared');
  fireEvent.click(screen.getAllByRole('button').find(element => element.tabIndex === 0)!);
  const dialog = screen.getByRole('dialog');
  expect(within(dialog).getByRole('img')).toHaveAttribute('src', 'second.jpg');
  api.invoke.mockResolvedValue({ data: { items: [photo('first', 'first-new.jpg'), photo('second', 'second-new.jpg'), photo('new')], ttl: 600 } });
  view.rerender(<GuestBrowseGallery {...props} refreshKey={1} />);
  await screen.findByText('3 memories shared');
  expect(screen.getByRole('dialog')).toBe(dialog);
  expect(within(dialog).getByText('2 / 3')).toBeInTheDocument();
  expect(within(dialog).getByRole('img')).toHaveAttribute('src', 'second.jpg');
  fireEvent.click(within(dialog).getByRole('button', { name: 'Next' }));
  expect(within(dialog).getByRole('img')).toHaveAttribute('src', 'first.jpg');
});
it('does not open hundreds of video decoders and releases thumbnails while the viewer is open', async () => {
  const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  const unload = vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
  api.invoke.mockResolvedValue({ data: { items: Array.from({ length: 100 }, (_, index) => ({ ...photo(String(index)), kind: 'video', mime_type: 'video/mp4' })) } });
  const view = render(<GuestBrowseGallery {...props} />);
  await screen.findByText('100 memories shared');
  expect(view.container.querySelectorAll('video')).toHaveLength(0);
  fireEvent.click(screen.getAllByRole('button').find(element => element.tabIndex === 0)!);
  expect(document.querySelectorAll('video')).toHaveLength(1);
  for (let i = 0; i < 110; i++) fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Next' }));
  expect(pause).toHaveBeenCalledTimes(110);
  expect(unload).toHaveBeenCalledTimes(110);
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  expect(document.querySelectorAll('video')).toHaveLength(1);
});
it('pauses hidden-tab polls, refreshes on stale return and avoids overlapping background requests', async () => {
  vi.useFakeTimers();
  let visibility: DocumentVisibilityState = 'visible';
  vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visibility);
  render(<GuestBrowseGallery {...props} />);
  await act(async () => {});
  expect(api.invoke).toHaveBeenCalledTimes(1);
  visibility = 'hidden';
  fireEvent(document, new Event('visibilitychange'));
  await act(() => vi.advanceTimersByTimeAsync(21100));
  expect(api.invoke).toHaveBeenCalledTimes(1);
  let finish!: (response: unknown) => void;
  api.invoke.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
  visibility = 'visible';
  fireEvent(document, new Event('visibilitychange'));
  expect(api.invoke).toHaveBeenCalledTimes(2);
  fireEvent(document, new Event('visibilitychange'));
  expect(api.invoke).toHaveBeenCalledTimes(2);
  await act(async () => { finish({ data: { items: [photo('new')], ttl: 600 } }); });
  expect(screen.getByText('1 memory shared')).toBeVisible();
  fireEvent(document, new Event('visibilitychange'));
  expect(api.invoke).toHaveBeenCalledTimes(2);
});
it('ignores a late response from the previous event', async () => {
  let finish!: (response: any) => void;
  api.invoke.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
  const view = render(<GuestBrowseGallery {...props} />);
  api.invoke.mockResolvedValue({ data: { items: [photo('other-event')] } });
  view.rerender(<GuestBrowseGallery {...props} token="other" />);
  await screen.findByText('1 memory shared');
  await act(async () => { finish({ data: { items: [photo('first'), photo('second')] } }); });
  expect(screen.getByText('1 memory shared')).toBeInTheDocument();
});
it('does not restart a six-second slideshow photo when the feed refreshes', async () => {
  const view = render(<GuestBrowseGallery {...props} />);
  await screen.findByText('2 memories shared');
  fireEvent.click(screen.getAllByRole('button').find(element => element.tabIndex === 0)!);
  vi.useFakeTimers();
  fireEvent.click(screen.getByRole('button', { name: 'Play Slideshow' }));
  await act(() => vi.advanceTimersByTimeAsync(4000));
  view.rerender(<GuestBrowseGallery {...props} refreshKey={1} />);
  await act(async () => {});
  await act(() => vi.advanceTimersByTimeAsync(2000));
  expect(within(screen.getByRole('dialog')).getByText('2 / 2')).toBeInTheDocument();
});
it('unloads offscreen photo sources and restores them when they reenter the viewport', async () => {
  const observers: { callback: (entries: any[]) => void; disconnected: boolean }[] = [];
  vi.stubGlobal('IntersectionObserver', class {
    state: typeof observers[number];
    constructor(callback: (entries: any[]) => void) { this.state = { callback, disconnected: false }; observers.push(this.state); }
    observe() {}
    disconnect() { this.state.disconnected = true; }
  });
  const view = render(<GuestBrowseGallery {...props} />);
  await screen.findByText('2 memories shared');
  expect(view.container.querySelectorAll('img')).toHaveLength(0);
  act(() => observers[0].callback([{ isIntersecting: true }]));
  expect(view.container.querySelectorAll('img')).toHaveLength(1);
  act(() => observers[0].callback([{ isIntersecting: false }]));
  expect(view.container.querySelectorAll('img')).toHaveLength(0);
  view.unmount();
  expect(observers.every(observer => observer.disconnected)).toBe(true);
});

it('saving and cancelling stay on the same gallery item, preserve position, and stop slideshow progression',async()=>{
 const view=render(<GuestBrowseGallery {...props}/>);await screen.findByText('2 memories shared');
 fireEvent.click(screen.getAllByRole('button').find(element=>element.tabIndex===0)!);
 const dialog=screen.getByRole('dialog');const source=within(dialog).getByRole('img').getAttribute('src');
 fireEvent.click(within(dialog).getByRole('button',{name:'Play Slideshow'}));
 fireEvent.click(within(dialog).getByRole('button',{name:'Download'}));
 expect(document.querySelector('video')).toBeNull();
 expect(screen.getAllByRole('dialog')).toHaveLength(1);
 expect(screen.getByRole('dialog')).toBe(dialog);expect(within(dialog).getByRole('img')).toHaveAttribute('src',source);
 expect(within(dialog).getByRole('button',{name:'Play Slideshow'})).toBeInTheDocument();
 expect(within(dialog).getByText('1 / 2')).toBeInTheDocument();
});

it('renders actual video poster images without opening or downloading the video source for grid previews',async()=>{
 api.invoke.mockResolvedValue({data:{items:[{...photo('v1','large-original.mov'),kind:'video',thumbnail_url:'small-poster.jpg'}]}});
 const view=render(<GuestBrowseGallery {...props}/>);await screen.findByText('1 memory shared');
 const image=view.container.querySelector('ul.grid img');expect(image).toHaveAttribute('src','small-poster.jpg');expect(view.container.querySelector('video')).toBeNull();expect(view.container.querySelector('[src="large-original.mov"]')).toBeNull();expect(view.container.querySelector('svg')).toBeTruthy();
});
