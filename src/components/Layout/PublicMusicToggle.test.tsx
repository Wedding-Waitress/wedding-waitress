import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Link, MemoryRouter, useLocation } from 'react-router-dom';
import { PublicMusicToggle } from './PublicMusicToggle';
import { isPublicMusicRoute, PUBLIC_MUSIC_SESSION_KEY, PublicMusicProvider } from './PublicMusicContext';

vi.mock('@/i18n/usePublicCopy', () => ({ usePublicCopy: () => (text: string) => text }));
let paused: WeakMap<HTMLMediaElement, boolean>;
let play: ReturnType<typeof vi.spyOn>;
let pause: ReturnType<typeof vi.spyOn>;
let load: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  sessionStorage.clear();
  paused = new WeakMap();
  vi.spyOn(HTMLMediaElement.prototype, 'paused', 'get').mockImplementation(function (this: HTMLMediaElement) { return paused.get(this) ?? true; });
  play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function (this: HTMLMediaElement) {
    paused.set(this, false); this.dispatchEvent(new Event('playing')); return Promise.resolve();
  });
  pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function (this: HTMLMediaElement) {
    paused.set(this, true); this.dispatchEvent(new Event('pause'));
  });
  load = vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); sessionStorage.clear(); });
function Page() {
  const { pathname } = useLocation();
  return <><PublicMusicToggle /><output data-testid="path">{pathname}</output>
    <Link to="/events">Events</Link><Link to="/">Home</Link><Link to="/dashboard">Dashboard</Link><Link to="/gallery/test">Guest gallery</Link>
    {pathname === '/' && <video data-testid="hero" autoPlay muted loop playsInline />}
  </>;
}
function setup(path = '/') {
  const view = render(<MemoryRouter initialEntries={[path]}><PublicMusicProvider><Page /></PublicMusicProvider></MemoryRouter>);
  const audio = view.container.querySelector('audio')!;
  return { ...view, audio };
}
const turnOn = async () => {
  fireEvent.click(screen.getByRole('button', { name: 'Turn sound on' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Mute sound' })).toHaveAttribute('aria-pressed', 'true'));
};
describe('persistent public background music', () => {
  it('does not render a control without the shared provider', () => {
    expect(render(<PublicMusicToggle />).container).toBeEmptyDOMElement();
  });
  it('starts silent without loading audio, including when the hero is absent', () => {
    const { audio } = setup('/events');
    expect(audio.muted).toBe(true); expect(audio.loop).toBe(true); expect(audio.preload).toBe('none');
    expect(audio.autoplay).toBe(false); expect(play).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Turn sound on' })).toHaveAttribute('aria-pressed', 'false');
  });
  it('toggles only background music and never touches the hero video', async () => {
    const { audio } = setup(); const hero = screen.getByTestId('hero') as HTMLVideoElement;
    hero.currentTime = 42; paused.set(hero, false);
    await turnOn(); expect(audio.muted).toBe(false); expect(hero.muted).toBe(true); expect(hero.currentTime).toBe(42);
    fireEvent.click(screen.getByRole('button', { name: 'Mute sound' }));
    expect(audio.muted).toBe(true); expect(audio.paused).toBe(false); expect(hero.paused).toBe(false);
    expect(play.mock.instances).toEqual([audio]); expect(pause).not.toHaveBeenCalled();
    expect(JSON.parse(sessionStorage.getItem(PUBLIC_MUSIC_SESSION_KEY)!)).toMatchObject({ enabled: false });
  });
  it('keeps the same playing audio and position through a public page change', async () => {
    const { audio, container } = setup(); await turnOn(); audio.currentTime = 61;
    fireEvent.click(screen.getByText('Events', { selector: 'a' }));
    expect(screen.getByTestId('path')).toHaveTextContent('/events');
    expect(container.querySelector('audio')).toBe(audio); expect(audio.currentTime).toBe(61);
    expect(audio.muted).toBe(false); expect(audio.paused).toBe(false); expect(play).toHaveBeenCalledOnce();
  });
  it('keeps muted preference on public navigation without restarting the track', async () => {
    const { audio } = setup(); await turnOn(); audio.currentTime = 23;
    fireEvent.click(screen.getByRole('button', { name: 'Mute sound' }));
    fireEvent.click(screen.getByText('Events', { selector: 'a' }));
    expect(audio.muted).toBe(true); expect(audio.currentTime).toBe(23); expect(play).toHaveBeenCalledOnce();
  });
  it.each(['Dashboard', 'Guest gallery'])('pauses outside the public website at %s', async destination => {
    const { audio } = setup(); await turnOn();
    fireEvent.click(screen.getByText(destination, { selector: 'a' }));
    expect(audio.muted).toBe(true); expect(audio.paused).toBe(true); expect(screen.queryByRole('button')).not.toBeInTheDocument();
    fireEvent.click(screen.getByText('Home', { selector: 'a' }));
    await waitFor(() => expect(audio.paused).toBe(false)); expect(audio.muted).toBe(false);
  });
  it('reports muted when play is blocked and lets the next speaker gesture retry', async () => {
    play.mockRejectedValueOnce(new DOMException('Blocked', 'NotAllowedError'));
    const { audio } = setup(); fireEvent.click(screen.getByRole('button', { name: 'Turn sound on' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Turn sound on' })).not.toHaveAttribute('aria-busy'));
    expect(audio.muted).toBe(true); await turnOn(); expect(play).toHaveBeenCalledTimes(2);
  });
  it('restores the visit preference and saved position when playback is allowed', async () => {
    sessionStorage.setItem(PUBLIC_MUSIC_SESSION_KEY, JSON.stringify({ enabled: true, position: 28 }));
    const { audio } = setup('/events'); Object.defineProperty(audio, 'duration', { value: 235 });
    fireEvent.loadedMetadata(audio);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Mute sound' })).toHaveAttribute('aria-pressed', 'true'));
    expect(audio.currentTime).toBe(28); expect(play).toHaveBeenCalledOnce();
  });
  it('does not claim music is playing when remembered autoplay is denied', async () => {
    sessionStorage.setItem(PUBLIC_MUSIC_SESSION_KEY, JSON.stringify({ enabled: true, position: 28 }));
    play.mockRejectedValueOnce(new DOMException('Blocked', 'NotAllowedError'));
    const { audio } = setup('/events');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Turn sound on' })).not.toHaveAttribute('aria-busy'));
    expect(audio.muted).toBe(true); expect(JSON.parse(sessionStorage.getItem(PUBLIC_MUSIC_SESSION_KEY)!)).toMatchObject({ enabled: true, position: 28 });
  });
  it('does not resume a saved muted visit automatically', () => {
    sessionStorage.setItem(PUBLIC_MUSIC_SESSION_KEY, JSON.stringify({ enabled: false, position: 9 }));
    const { audio } = setup('/events'); expect(audio.muted).toBe(true); expect(play).not.toHaveBeenCalled();
  });
  it('ignores stale play promises after cancellation and a newer successful request', async () => {
    let resolve!: () => void; play.mockImplementationOnce(() => new Promise<void>(done => { resolve = done; }));
    const { audio } = setup(); fireEvent.click(screen.getByRole('button', { name: 'Turn sound on' }));
    expect(screen.getByRole('button', { name: 'Mute sound' })).toHaveAttribute('aria-busy', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Mute sound' })); expect(audio.muted).toBe(true);
    await turnOn(); await act(async () => resolve());
    expect(audio.muted).toBe(false); expect(screen.getByRole('button', { name: 'Mute sound' })).toHaveAttribute('aria-pressed', 'true');
  });
  it('never enables audio from a late play promise after leaving the website', async () => {
    let resolve!: () => void; play.mockImplementationOnce(() => new Promise<void>(done => { resolve = done; }));
    const { audio } = setup(); fireEvent.click(screen.getByRole('button', { name: 'Turn sound on' }));
    fireEvent.click(screen.getByText('Dashboard', { selector: 'a' })); await act(async () => resolve());
    expect(audio.muted).toBe(true); expect(audio.paused).toBe(true); expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
  it('remains usable when session storage is unavailable', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new DOMException('Denied', 'SecurityError'); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('Denied', 'SecurityError'); });
    const { audio } = setup(); await turnOn(); expect(audio.muted).toBe(false);
  });
  it('stores the latest position on page exit and silences audio on unmount', async () => {
    const { audio, unmount } = setup(); await turnOn(); fireEvent.loadedMetadata(audio); audio.currentTime = 44;
    fireEvent(window, new Event('pagehide'));
    expect(JSON.parse(sessionStorage.getItem(PUBLIC_MUSIC_SESSION_KEY)!)).toEqual({ enabled: true, position: 44 });
    expect(audio.muted).toBe(true); expect(audio.paused).toBe(true);
    const show = new Event('pageshow'); Object.defineProperty(show, 'persisted', { value: true });
    fireEvent(window, show); await waitFor(() => expect(audio.muted).toBe(false));
    unmount(); expect(audio.muted).toBe(true); expect(audio.paused).toBe(true);
  });
  it('reflects a media error honestly and allows retry without changing the hero', async () => {
    const { audio } = setup(); await turnOn(); Object.defineProperty(audio, 'error', { configurable: true, value: { code: 2 } });
    fireEvent.error(audio); expect(audio.muted).toBe(true); expect(screen.getByRole('button', { name: 'Turn sound on' })).toHaveAttribute('aria-pressed', 'false');
    load.mockImplementationOnce(() => { Object.defineProperty(audio, 'error', { configurable: true, value: null }); });
    await turnOn(); expect(load).toHaveBeenCalledOnce();
  });
});
it.each(['/', '/events', '/events/weddings', '/products', '/floor-plan', '/blog/test', '/privacy', '/venues', '/venues/test'])('recognizes shared public website route %s', path => expect(isPublicMusicRoute(path)).toBe(true));
it.each(['/dashboard', '/account', '/gallery/test', '/s/couple/video-wishes', '/s/couple', '/shared-running-sheet/test', '/admin', '/unsubscribe'])('excludes guest and private route %s', path => expect(isPublicMusicRoute(path)).toBe(false));
