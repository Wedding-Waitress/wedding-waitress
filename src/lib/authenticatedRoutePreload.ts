type IdleWindow = Window & {
  requestIdleCallback?: (callback: IdleRequestCallback, options?: IdleRequestOptions) => number;
  cancelIdleCallback?: (handle: number) => void;
};

export const loadDashboardRoute = () => import('@/pages/Dashboard');
export const loadAccountRoute = () => import('@/pages/Account');
export const loadAdminRoute = () => import('@/pages/Admin');
export const loadUpgradeCheckoutRoute = () => import('@/pages/UpgradeCheckout');

export function preloadAuthenticatedDestination(pathname: string) {
  const exact = pathname.replace(/\/+$/, '');
  const load = exact === '/dashboard/upgrade/checkout' ? loadUpgradeCheckoutRoute
    : /^\/dashboard(?:\/|$)/.test(exact) ? loadDashboardRoute
    : /^\/account(?:\/|$)/.test(exact) ? loadAccountRoute
    : /^\/admin(?:\/|$)/.test(exact) ? loadAdminRoute : undefined;
  // Download the requested module only. Auth gates still decide whether to mount it.
  if (load) void load().catch(() => {});
}

type PreloadConnection = { saveData?: boolean; effectiveType?: string; downlink?: number; rtt?: number };

/** Avoid making early navigation compete with speculative downloads on constrained links. */
export const allowSpeculativeRouteLoading = (connection?: PreloadConnection) => {
  if (!connection) return false; // unknown connection: continue warming on explicit intent
  return !connection.saveData && (!connection.effectiveType || connection.effectiveType === '4g') &&
    (typeof connection.downlink !== 'number' || connection.downlink >= 2.5) &&
    (typeof connection.rtt !== 'number' || connection.rtt < 150);
};

export const scheduleIdleWork = (work: () => void, timeout = 1_500) => {
  if (typeof window === 'undefined') return () => undefined;

  const idleWindow = window as IdleWindow;
  let idleHandle: number | undefined;
  // Give the initial authenticated paint and first interaction priority before
  // using idle bandwidth for route chunks.
  const timerHandle = window.setTimeout(() => {
    if (idleWindow.requestIdleCallback) {
      idleHandle = idleWindow.requestIdleCallback(work, { timeout });
    } else {
      work();
    }
  }, Math.min(timeout, 750));

  return () => {
    window.clearTimeout(timerHandle);
    if (idleHandle !== undefined) idleWindow.cancelIdleCallback?.(idleHandle);
  };
};
