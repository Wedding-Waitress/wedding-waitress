import { useLayoutEffect, useRef } from 'react';

/** Read the existing tool cards; size only the opt-in gathering grid. */
export function useGatheringToolCardSize() {
  const gridRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const grid = gridRef.current;
    const tools = grid?.closest('.ww-homepage')?.querySelector<HTMLElement>('[data-homepage-product-grid]');
    if (!grid || !tools) return;
    const desktop = window.matchMedia('(min-width: 1024px)');
    let frame = 0;
    const clear = () => {
      delete grid.dataset.matchTools;
      delete grid.dataset.cardSpacing;
      delete grid.dataset.sizing;
      grid.style.removeProperty('--ww-gathering-card-width');
      grid.style.removeProperty('--ww-gathering-card-height');
    };
    const contentFits = () => [...grid.querySelectorAll<HTMLElement>('.ww-home-product-body')].every(body => {
      const bounds = body.getBoundingClientRect();
      return body.scrollHeight <= body.clientHeight + 1 &&
        [...body.querySelectorAll<HTMLElement>('h3,p,.ww-home-product-link')].every(part => {
          const rect = part.getBoundingClientRect();
          return part.scrollWidth <= part.clientWidth + 1 && rect.top >= bounds.top - 1 && rect.bottom <= bounds.bottom + 1;
        });
    });
    const measure = () => {
      if (!desktop.matches) { clear(); return; }
      const cards = [...tools.querySelectorAll<HTMLElement>('[data-homepage-product]')];
      const reference = cards.map(card => card.getBoundingClientRect()).reduce<DOMRect | null>((largest, rect) =>
        rect.width > 0 && rect.height > 0 && (!largest || rect.height > largest.height) ? rect : largest, null);
      if (!reference) { clear(); return; }
      grid.dataset.sizing = 'true';
      grid.style.setProperty('--ww-gathering-card-width', reference.width + 'px');
      grid.style.setProperty('--ww-gathering-card-height', reference.height + 'px');
      grid.dataset.matchTools = 'true';
      // Keep current spacing whenever possible; compact only enough to fit the
      // unchanged text. The complete card remains the keyboard/touch link.
      for (const spacing of ['normal', 'tight', 'compact']) {
        grid.dataset.cardSpacing = spacing;
        if (contentFits()) { delete grid.dataset.sizing; return; }
      }
      // Never hide content if a future translation exceeds the reference size.
      clear();
    };
    const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(measure); };
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(schedule);
    resize?.observe(tools);
    tools.querySelectorAll<HTMLElement>('[data-homepage-product]').forEach(card => resize?.observe(card));
    const text = new MutationObserver(schedule);
    text.observe(tools, { childList: true, characterData: true, subtree: true });
    text.observe(grid, { childList: true, characterData: true, subtree: true });
    desktop.addEventListener?.('change', schedule);
    window.addEventListener('resize', schedule);
    document.fonts?.addEventListener?.('loadingdone', schedule);
    measure();
    return () => {
      cancelAnimationFrame(frame);
      resize?.disconnect();
      text.disconnect();
      desktop.removeEventListener?.('change', schedule);
      window.removeEventListener('resize', schedule);
      document.fonts?.removeEventListener?.('loadingdone', schedule);
      clear();
    };
  }, []);
  return gridRef;
}
