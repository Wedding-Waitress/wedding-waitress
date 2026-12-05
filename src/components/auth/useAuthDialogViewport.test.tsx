import React from 'react';
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { preventMobileDialogAutofocus, useAuthDialogViewport } from './useAuthDialogViewport';

function Card({ open = true }: { open?: boolean }) {
  const ref = useAuthDialogViewport(open);
  return <div ref={ref} data-testid="card"><input aria-label="field" /></div>;
}
const setup = (mobile = true) => {
  vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: mobile } as MediaQueryList);
  const viewport = Object.assign(new EventTarget(), { height: 700, offsetTop: 0 });
  vi.stubGlobal('visualViewport', viewport);
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => { callback(0); return 1; });
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  return viewport;
};
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
describe('mobile account dialog visible viewport', () => {
  it('tracks keyboard height and viewport panning independently of layout height', () => {
    const viewport = setup(); render(<Card />);
    const card = screen.getByTestId('card');
    expect(card.style.getPropertyValue('--auth-visible-height')).toBe('700px');
    act(() => { viewport.height = 310; viewport.offsetTop = 125; viewport.dispatchEvent(new Event('resize')); });
    expect(card.style.getPropertyValue('--auth-visible-height')).toBe('310px');
    expect(card.style.getPropertyValue('--auth-visible-top')).toBe('125px');
    act(() => { viewport.offsetTop = 45; viewport.dispatchEvent(new Event('scroll')); });
    expect(card.style.getPropertyValue('--auth-visible-top')).toBe('45px');
  });
  it('leaves desktop positioning untouched', () => {
    setup(false); render(<Card />);
    expect(screen.getByTestId('card').style.getPropertyValue('--auth-visible-height')).toBe('');
  });
  it('removes viewport listeners on close', () => {
    const viewport = setup(), remove = vi.spyOn(viewport, 'removeEventListener');
    const { rerender } = render(<Card />); rerender(<Card open={false} />);
    expect(remove).toHaveBeenCalledWith('resize', expect.any(Function));
    expect(remove).toHaveBeenCalledWith('scroll', expect.any(Function));
  });
  it('reveals the focused field when the keyboard would cover it', () => {
    const viewport = setup(); render(<Card />);
    const card = screen.getByTestId('card'), input = screen.getByLabelText('field');
    vi.spyOn(card, 'getBoundingClientRect').mockReturnValue({ top: 20, bottom: 320 } as DOMRect);
    vi.spyOn(input, 'getBoundingClientRect').mockReturnValue({ top: 450, bottom: 496 } as DOMRect);
    const reveal = vi.fn(); input.scrollIntoView = reveal; input.focus();
    act(() => { viewport.height = 330; viewport.dispatchEvent(new Event('resize')); });
    expect(reveal).toHaveBeenCalledWith({ block: 'nearest' });
    expect(document.activeElement).toBe(input);
  });
  it('waits for a deliberate mobile tap before opening the keyboard, while preserving desktop autofocus', () => {
    setup(); const mobile = new Event('open', { cancelable: true }); preventMobileDialogAutofocus(mobile); expect(mobile.defaultPrevented).toBe(true);
    vi.mocked(window.matchMedia).mockReturnValue({ matches: false } as MediaQueryList);
    const desktop = new Event('open', { cancelable: true }); preventMobileDialogAutofocus(desktop); expect(desktop.defaultPrevented).toBe(false);
  });
});
