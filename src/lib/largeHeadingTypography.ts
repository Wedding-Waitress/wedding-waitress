/** Only interface headings opt in. Customer artwork and document renderers
 * retain their own typography, including when mounted inside a dialog. */
export const LARGE_HEADING_MARKER = 'data-ww-large-heading';
export const HEADING_EXCLUSIONS = [
  '[data-print-mirror-document]', '[data-print-mirror-presentation]',
  '[data-dashboard-artwork]', '[data-reception-room-canvas]',
  '[data-slideshow-preview-stage]', '[data-signage-fit-preview]',
  '[data-a4-preview-page]', '[data-dietary-a4-preview]',
  '.ww-itc-preview', '.ww-placecards-preview', '.ww-invitations-preview',
  '.dietary-a4-preview', '#qr-preview', '[class*="previewStage"]',
  '[class*="previewCanvas"]', '[class*="previewSheet"]',
  '[class*="previewViewport"]', '[class*="boothCapturePreview"]',
  '[data-dashboard-profile-menu]', '[data-dashboard-sidebar]',
  '[data-sidebar="sidebar"]', '.ww-sidebar-background',
  'svg', 'canvas', 'iframe', '.sr-only', '[aria-hidden="true"]',
].join(',');

const CANDIDATES = 'h1,h2,h3,h4,h5,h6,[role="heading"],[data-ww-heading],[data-ww-paper-size],.ww-signage-guidelines-title,[data-export-controls-heading],[class*="printSizeTitle"],[class*="sectionHeading"]';
const PORTALS = '[role="dialog"],[role="alertdialog"],[data-radix-popper-content-wrapper]';

export function updateLargeHeadings(scope: ParentNode = document.body, changedScopes: readonly ParentNode[] = [scope]) {
  const updates: Array<{heading: HTMLElement; category: string}> = [];
  const allHeadings = new Set<HTMLElement>();
  for (const scope of changedScopes) {
    if (scope instanceof HTMLElement && scope.hasAttribute(LARGE_HEADING_MARKER) && !scope.matches(CANDIDATES)) {
      scope.removeAttribute(LARGE_HEADING_MARKER);
    }
    const headings = Array.from(scope.querySelectorAll<HTMLElement>(CANDIDATES));
    if (scope instanceof HTMLElement && scope.matches(CANDIDATES)) headings.unshift(scope);
    headings.forEach(heading => allHeadings.add(heading));
  }
  for (const heading of allHeadings) {
    if (heading.closest(HEADING_EXCLUSIONS)) continue;
    if (!heading.closest('#root') && !heading.closest(PORTALS)) continue;
    const printSize = heading.matches('[data-ww-paper-size],[class*="printSizeTitle"]');
    if (!printSize && heading.closest('button,a,[role="button"]')) continue;
    // Editable titles can render their entire wording as a button. Those are
    // controls, whose existing label typography the owner asked to preserve.
    if (heading.querySelector('button,a,[role="button"],input,select,textarea')) continue;
    if (heading.hasAttribute(LARGE_HEADING_MARKER)) {
      const requested = heading.getAttribute('data-ww-heading');
      if (printSize) updates.push({heading, category: 'main'});
      else if (requested === 'main' || requested === 'workspace' || requested === 'control') updates.push({heading, category: requested});
      continue;
    }
    const size = parseFloat(getComputedStyle(heading).fontSize);
    let category: string | undefined;
    if (heading.closest('.ww-public') && !heading.closest(PORTALS)) {
      if (heading.matches('h1.ww-display')) category = 'hero';
      else if (heading.matches('.ww-title') || (size >= 30 && heading.matches('h1,h2'))
        || (heading.matches('h2') && /(?:^|\s)(?:\w+:)*text-(?:3xl|4xl|5xl|6xl)(?:\s|$)/.test(heading.className))) category = 'section';
    } else if (heading.hasAttribute('data-export-controls-heading')) category = 'control';
    else if (heading.getAttribute('data-ww-heading') === 'workspace') category = 'workspace';
    else if (heading.getAttribute('data-ww-heading') === 'control') category = 'control';
    else if (printSize || heading.getAttribute('data-ww-heading') === 'main') category = 'main';
    else if (heading.matches('[role="dialog"] h2,[role="alertdialog"] h2') && size >= 18) category = 'main';
    else if (heading.matches('h1') && size < 20) category = 'control';
    else if (size >= 20) category = size >= 24 || heading.matches('h1') ? 'main' : 'compact';
    if (category) updates.push({heading, category});
  }
  // Finish all computed-size reads before changing any heading's typography.
  for (const {heading,category} of updates) {
    if (heading.getAttribute(LARGE_HEADING_MARKER) !== category) heading.setAttribute(LARGE_HEADING_MARKER,category);
  }
}

/** Catch lazy routes, guided steps and portalled panels as they mount. */
export function startLargeHeadingTypography() {
  let frame = 0;
  const pending = new Set<ParentNode>();
  const flush = () => {
    frame = 0;
    if (pending.size) updateLargeHeadings(document.body, [...pending]);
    pending.clear();
  };
  const schedule = (scope: ParentNode = document.body) => {
    if ([...pending].some(parent => parent instanceof Element && parent.contains(scope as Node))) return;
    for (const prior of pending) if (scope instanceof Element && scope.contains(prior as Node)) pending.delete(prior);
    pending.add(scope);
    if (!frame) frame = requestAnimationFrame(flush);
  };
  const observer = new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'attributes') {
        const target = record.target as Element;
        const current = target.getAttribute(record.attributeName!);
        if (record.oldValue === current) continue;
        if (record.attributeName === 'style' && document.body.hasAttribute('data-ww-dashboard-stage-two')) {
          // Scroll locks and popper coordinates cannot change a heading's font.
          const typography = (value: string | null) => (value ?? '').split(';')
            .map(part => part.trim())
            .filter(part => !/^--removed-body-scroll-bar-size\s*:/i.test(part))
            .filter(part => /^(?:font(?:-[\w-]+)?|line-height|display|all|--[\w-]+)\s*:/i.test(part))
            .sort().join(';');
          if (typography(record.oldValue) === typography(current)) continue;
        }
        schedule(target);
      }
      else record.addedNodes.forEach(node => { if (node instanceof Element) schedule(node); });
    }
  });
  updateLargeHeadings();
  observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeOldValue: true, attributeFilter: ['class', 'style', 'data-ww-heading'] });
  const refresh = () => schedule();
  window.addEventListener('resize', refresh);
  void document.fonts?.ready.then(refresh);
  return () => {
    observer.disconnect();
    window.removeEventListener('resize', refresh);
    if (frame) cancelAnimationFrame(frame);
  };
}
