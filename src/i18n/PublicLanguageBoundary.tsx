import React, { lazy, Suspense, useEffect } from 'react';
import { createInstance } from 'i18next';
import { I18nextProvider } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import enCommon from './locales/en/common.json';
import enLanding from './locales/en/landing.json';
import enDashboard from './locales/en/dashboard.json';
import { isPublicLanguageRoute, isPublicQrLanguageRoute } from './publicLanguageRoutes';
import { loadGuestLookupRoute, loadVideoWishesRoute } from '@/lib/guestRoutePreload';

// The guest and marketing language catalogues are not part of the signed-in
// app's startup. Keep the existing public language detector and resources.
const loadPublicLanguage = () => import('./PublicLocaleProvider');
const PublicLocaleProvider = lazy(() => loadPublicLanguage().then(m => ({ default: m.PublicLocaleProvider })));

const loadQrLanguage = () => import('./GuestQrLocaleProvider');
const GuestQrLocaleProvider = lazy(() => loadQrLanguage().then(m => ({ default: m.GuestQrLocaleProvider })));

export function preloadPublicLanguage(pathname: string) {
  if (!isPublicLanguageRoute(pathname)) return;
  void (isPublicQrLanguageRoute(pathname) ? loadQrLanguage() : loadPublicLanguage()).catch(() => {});
  // QR guests get their route and language resources concurrently.
  if (/^\/s\/[^/]+\/video-wishes\/?$/.test(pathname)) void loadVideoWishesRoute().catch(() => {});
  else if (/^\/s\/[^/]+\/?$/.test(pathname)) void loadGuestLookupRoute().catch(() => {});
}

// No detector, persistence or initReactI18next plugin here. Visiting a dashboard
// never overwrites the visitor's independently remembered public language.
export const dashboardEnglishI18n = createInstance();
void dashboardEnglishI18n.init({
  lng: 'en', fallbackLng: 'en', initImmediate: false, defaultNS: 'common',
  resources: { en: { common: enCommon, landing: enLanding, dashboard: enDashboard } },
  interpolation: { escapeValue: false },
});

function EnglishLocaleProvider({ children }: React.PropsWithChildren) {
  useEffect(() => {
    document.documentElement.lang = 'en';
    document.documentElement.dir = 'ltr';
  }, []);
  return <I18nextProvider i18n={dashboardEnglishI18n}>{children}</I18nextProvider>;
}

export function PublicLanguageBoundary({ children, fallback = null }: React.PropsWithChildren<{ fallback?: React.ReactNode }>) {
  const { pathname } = useLocation();
  if (!isPublicLanguageRoute(pathname)) return <EnglishLocaleProvider>{children}</EnglishLocaleProvider>;
  const Provider = isPublicQrLanguageRoute(pathname) ? GuestQrLocaleProvider : PublicLocaleProvider;
  return <Suspense fallback={fallback}><Provider>{children}</Provider></Suspense>;
}
