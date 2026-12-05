import { useEffect, type RefObject } from 'react';

/** Recheck the whole name section as a software keyboard resizes/pans the viewport. */
export function useUploadNameKeyboardReveal(required: boolean, sectionRef: RefObject<HTMLElement>, inputRef: RefObject<HTMLInputElement>) {
  useEffect(() => {
    if (!required) return;
    let frame = 0;
    const reveal = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const section = sectionRef.current;
        if (!section || document.activeElement !== inputRef.current) return;
        const viewport = window.visualViewport;
        const top = (viewport?.offsetTop ?? 0) + 16;
        const bottom = (viewport?.offsetTop ?? 0) + (viewport?.height ?? window.innerHeight) - 16;
        let rect = section.getBoundingClientRect();
        if (rect.bottom > bottom || rect.top < top) {
          section.scrollIntoView?.({block:'center',behavior:'instant' as ScrollBehavior});
          rect = section.getBoundingClientRect();
        }
        const delta = rect.bottom > bottom ? rect.bottom - bottom : rect.top < top ? rect.top - top : 0;
        if (Math.abs(delta) < 1) return;
        let scroller = section.parentElement;
        while (scroller && !( /(auto|scroll)/.test(getComputedStyle(scroller).overflowY) && scroller.scrollHeight > scroller.clientHeight)) scroller = scroller.parentElement;
        if (scroller && scroller !== document.body && scroller !== document.documentElement) scroller.scrollBy({top: delta, behavior:'instant' as ScrollBehavior});
        else window.scrollBy({top: delta, behavior:'instant' as ScrollBehavior});
      });
    };
    reveal();
    const timers = [100, 300, 600, 1000].map(delay => setTimeout(reveal, delay));
    window.visualViewport?.addEventListener('resize', reveal);
    window.visualViewport?.addEventListener('scroll', reveal);
    window.addEventListener('resize', reveal);
    return () => {
      cancelAnimationFrame(frame); timers.forEach(clearTimeout);
      window.visualViewport?.removeEventListener('resize', reveal);
      window.visualViewport?.removeEventListener('scroll', reveal);
      window.removeEventListener('resize', reveal);
    };
  }, [required, sectionRef, inputRef]);
}
