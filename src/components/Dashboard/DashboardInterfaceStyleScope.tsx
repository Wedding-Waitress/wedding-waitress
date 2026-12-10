import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';
import '@/styles/DashboardStageTwo.css';
import '@/styles/DashboardPalette.css';
import '@/styles/DashboardRefinements.css';
import '@/styles/DashboardInterface.css';
import '@/styles/DashboardTablesReference.css';
import '@/styles/DashboardDetailRefinements.css';
import '@/styles/DashboardBorderRefinement.css';
import '@/styles/DashboardSurfaceContrast.css';
import '@/styles/ChampagneApplicationBackground.css';
import '@/styles/MarkedRedActionContrast.css';

const TABLES_REFERENCE_TABS = new Set([
  'my-events', 'dashboard', 'table-list', 'guest-list', 'qr-code', 'signage',
  'invitations', 'place-cards', 'individual-table-chart', 'floor-plan',
  'dietary-chart', 'full-seating-chart', 'live-slideshow', 'dj-mc-questionnaire',
  'running-sheet', 'photo-callout-cards', 'photo-video-gallery',
]);

/** Route-owned visual scope also reaches Radix portals outside the app root. */
export const DashboardInterfaceStyleScope = () => {
  const { pathname, search } = useLocation();
  useLayoutEffect(() => {
    const enabled = /^\/(dashboard|account|admin)(\/|$)/.test(pathname)
      || /^\/(dj-mc|djmc|shared-running-sheet|running-sheet)\/[^/]+(?:\/[^/]+)?\/?$/.test(pathname);
    const stageTwo = /^\/(dashboard|account|admin)(\/|$)/.test(pathname);
    document.body.toggleAttribute('data-ww-dashboard-stage-two', stageTwo);
    const mediaWorkspace = /^\/dashboard\/photo-video-gallery(?:\/|$)/.test(pathname);
    const guidedSetup = /^\/onboarding\/event-setup\/?$/.test(pathname);
    const tab = mediaWorkspace ? 'photo-video-gallery' : new URLSearchParams(search).get('tab') || 'my-events';
    if (guidedSetup) document.body.setAttribute('data-ww-tables-reference', 'guided-setup');
    else if ((/^\/dashboard\/?$/.test(pathname) || mediaWorkspace) && TABLES_REFERENCE_TABS.has(tab))
      document.body.setAttribute('data-ww-tables-reference', tab);
    else document.body.removeAttribute('data-ww-tables-reference');
    if (enabled) document.body.setAttribute('data-ww-dashboard-ui', 'true');
    else document.body.removeAttribute('data-ww-dashboard-ui');
    return () => { document.body.removeAttribute('data-ww-dashboard-ui'); document.body.removeAttribute('data-ww-dashboard-stage-two'); document.body.removeAttribute('data-ww-tables-reference'); };
  }, [pathname, search]);
  return null;
};
