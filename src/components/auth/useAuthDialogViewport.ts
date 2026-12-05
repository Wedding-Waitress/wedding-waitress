import { useLayoutEffect, useRef } from 'react';

/** Keep account dialogs inside the visible viewport when mobile browser
 * controls or the keyboard resize/pan it. No global scroll overrides. */
export function useAuthDialogViewport(open: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!open) return;
    const viewport = window.visualViewport;
    let frame = 0;
    const update = () => {
      const dialog = ref.current;
      if (!dialog || !window.matchMedia('(max-width: 767px)').matches) return;
      dialog.style.setProperty('--auth-visible-height', (viewport?.height ?? window.innerHeight) + 'px');
      dialog.style.setProperty('--auth-visible-top', (viewport?.offsetTop ?? 0) + 'px');
      const focused = document.activeElement;
      if (focused instanceof HTMLElement && dialog.contains(focused) && focused.matches('input,textarea,[role="combobox"]')) {
        const field = focused.getBoundingClientRect(), bounds = dialog.getBoundingClientRect();
        if (field.top < bounds.top + 12 || field.bottom > bounds.bottom - 12) focused.scrollIntoView({ block: 'nearest' });
      }
    };
    const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(update); };
    update();
    viewport?.addEventListener('resize', schedule);
    viewport?.addEventListener('scroll', schedule);
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      viewport?.removeEventListener('resize', schedule);
      viewport?.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [open]);
  return ref;
}

export const preventMobileDialogAutofocus = (event: Event) => {
  // Read the form before deliberately opening a keyboard.
  if (window.matchMedia('(max-width: 767px)').matches) event.preventDefault();
};
