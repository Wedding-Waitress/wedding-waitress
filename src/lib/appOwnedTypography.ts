import { createRenderedInterfaceFilter } from "./renderedInterfaceFilter";
export const MANROPE_14_MEDIUM_MARKER = "data-ww-manrope-14-medium";

const APP_PORTAL_SELECTOR = [
  "[data-radix-popper-content-wrapper]",
  '[role="dialog"][data-state]',
  '[role="alertdialog"][data-state]',
  '[role="menu"][data-state]',
  '[role="listbox"][data-state]',
  '[role="tooltip"][data-state]',
  "[data-sonner-toaster]",
  "[data-radix-toast-viewport]",
].join(",");

const FORM_CONTROLS_WITH_RENDERED_TEXT = new Set([
  "BUTTON",
  "INPUT",
  "OPTION",
  "SELECT",
  "TEXTAREA",
]);

const hasRenderedText = (element: Element) =>
  FORM_CONTROLS_WITH_RENDERED_TEXT.has(element.tagName) ||
  Array.from(element.childNodes).some(
    (node) => node.nodeType === Node.TEXT_NODE && Boolean(node.textContent?.trim()),
  );

const isAppOwned = (element: Element) => {
  const appRoot = document.getElementById("root");
  return Boolean(appRoot?.contains(element) || element.closest(APP_PORTAL_SELECTOR));
};

const primaryFontFamily = (fontFamily: string) =>
  fontFamily.split(",")[0]?.trim().replace(/^['"]|['"]$/g, "").toLowerCase();

const isComputed14px = (fontSize: string) => {
  if (fontSize === "14px") return true;
  if (!fontSize.endsWith("rem")) return false;

  const rootFontSize = Number.parseFloat(
    window.getComputedStyle(document.documentElement).fontSize,
  );
  return Number.parseFloat(fontSize) * (rootFontSize || 16) === 14;
};

export const isManrope14Regular = (style: CSSStyleDeclaration) =>
  primaryFontFamily(style.fontFamily) === "manrope" &&
  style.fontStyle === "normal" &&
  isComputed14px(style.fontSize) &&
  style.fontWeight === "400";

const elementQualifies = (element: Element) => {
  if (!hasRenderedText(element) || !isAppOwned(element)) return false;
  // Guest List owns a 13px/600 typography contract. Its ordinary text cannot
  // qualify for the global 14px/400 correction; explicit font overrides still can.
  if (element.closest(".ww-guest-list-page,.ww-guest-list-typography,.ww-guest-list-dialog,.ww-guest-list-drawer,.ww-guest-analytics-drawer,.ww-guest-intelligence-drawer,.ww-guest-list-menu") &&
      !element.closest('[style*="font-family"],[style*="font-size"],[style*="font:"]')) return false;
  return isManrope14Regular(window.getComputedStyle(element));
};

export const normalizeAppOwnedTypography = (scope: ParentNode = document.body, changedScopes: readonly ParentNode[] = [scope]) => {
  // Batch dirty branches without promoting siblings to their unchanged page root.
  // A marked ancestor still owns inherited text and must be measured as a unit.
  const roots = [...new Set(changedScopes.map(root => root instanceof Element
    ? root.closest(`[${MANROPE_14_MEDIUM_MARKER}]`) ?? root : root))];
  const candidates = [...new Set(roots.flatMap(root => [
    ...(root instanceof Element ? [root] : []), ...Array.from(root.querySelectorAll("*")),
  ]))];

  const transitionSnapshots = new Map<
    HTMLElement | SVGElement,
    { hadStyleAttribute: boolean; value: string; priority: string }
  >();
  const disableTransition = (element: Element) => {
    if (
      !(element instanceof HTMLElement || element instanceof SVGElement) ||
      transitionSnapshots.has(element)
    ) {
      return;
    }
    transitionSnapshots.set(element, {
      hadStyleAttribute: element.hasAttribute("style"),
      value: element.style.getPropertyValue("transition"),
      priority: element.style.getPropertyPriority("transition"),
    });
    element.style.setProperty("transition", "none", "important");
  };

  const rendered = createRenderedInterfaceFilter();
  const visibleCandidates = candidates.filter(element =>
    (element.hasAttribute(MANROPE_14_MEDIUM_MARKER) || hasRenderedText(element)) && rendered(element),
  );
  const previouslyMarked = visibleCandidates.filter((element) =>
    element.hasAttribute(MANROPE_14_MEDIUM_MARKER),
  );
  previouslyMarked.forEach(disableTransition);
  previouslyMarked.forEach((element) =>
    element.removeAttribute(MANROPE_14_MEDIUM_MARKER),
  );
  const qualifying = visibleCandidates.filter(elementQualifies);
  qualifying.forEach(disableTransition);
  qualifying.forEach((element) =>
    element.setAttribute(MANROPE_14_MEDIUM_MARKER, ""),
  );
  qualifying.forEach((element) => void window.getComputedStyle(element).fontWeight);
  transitionSnapshots.forEach(({ hadStyleAttribute, value, priority }, element) => {
    if (value) {
      element.style.setProperty("transition", value, priority);
    } else {
      element.style.removeProperty("transition");
      if (!hadStyleAttribute && !element.getAttribute("style")) {
        element.removeAttribute("style");
      }
    }
  });

  return qualifying.length;
};

export const startAppOwnedTypographyNormalization = () => {
  let animationFrame = 0;
  let observer: MutationObserver;
  const pendingScopes = new Set<ParentNode>();

  const observe = () => {
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ["class", "style"],
      attributeOldValue: true,
      childList: true,
      characterData: true,
      subtree: true,
    });
  };

  const flush = () => {
    animationFrame = 0;
    observer.disconnect();
    const scopes = [...pendingScopes];
    if (scopes.length) normalizeAppOwnedTypography(document.body, scopes);
    pendingScopes.clear();
    observer.takeRecords();
    observe();
  };

  const schedule = (scope: ParentNode = document.body) => {
    if ([...pendingScopes].some((parent) => parent instanceof Element && parent.contains(scope as Node))) return;
    for (const pending of pendingScopes) if (scope instanceof Element && scope.contains(pending as Node)) pendingScopes.delete(pending);
    pendingScopes.add(scope);
    if (!animationFrame) animationFrame = window.requestAnimationFrame(flush);
  };

  observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      if (mutation.type === "childList") {
        mutation.addedNodes.forEach((node) => {
          if (node instanceof Element) schedule(node);
          else if (node.nodeType === Node.TEXT_NODE && node.parentElement) schedule(node.parentElement);
        });
        return;
      }
      const target =
        mutation.target.nodeType === Node.TEXT_NODE
          ? mutation.target.parentElement
          : mutation.target;
      if (!(target instanceof Element)) return;
      if (mutation.type === "attributes") {
        const current = target.getAttribute(mutation.attributeName!);
        if (mutation.oldValue === current) return;
        // Popup scroll locking and positioning do not change text typography.
        if (mutation.attributeName === "style") {
          const typography = (value: string | null) => (value ?? "")
            .split(";").map((part) => part.trim())
            .filter((part) => !document.body.hasAttribute("data-ww-dashboard-stage-two") || !/^--removed-body-scroll-bar-size\s*:/i.test(part))
            .filter((part) => /^(?:font(?:-[\w-]+)?|line-height|display|all|--[\w-]+)\s*:/i.test(part))
            .sort().join(";");
          if (typography(mutation.oldValue) === typography(current)) return;
        }
      }
      schedule(target);
    });
  });

  normalizeAppOwnedTypography();
  observe();

  const refreshAll = () => schedule(document.body);
  window.addEventListener("resize", refreshAll);
  void document.fonts?.ready.then(refreshAll);

  return () => {
    observer.disconnect();
    window.removeEventListener("resize", refreshAll);
    if (animationFrame) window.cancelAnimationFrame(animationFrame);
  };
};
