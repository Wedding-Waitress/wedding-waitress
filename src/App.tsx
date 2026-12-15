import { PublicMusicProvider } from '@/components/Layout/PublicMusicContext';
import { flags } from '@/lib/featureFlags';
import { useEffect, lazy, Suspense } from "react";
import { loadGuestLookupRoute, loadVideoWishesRoute } from '@/lib/guestRoutePreload';
import "./App.css";
import { DashboardInterfaceStyleScope } from '@/components/Dashboard/DashboardInterfaceStyleScope';
import { CurrencyProvider } from "@/contexts/CurrencyContext";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { PublicLanguageBoundary } from './i18n/PublicLanguageBoundary';
import { PublicMotion } from "@/components/Layout/PublicMotion";
import { ThemeProvider } from "next-themes";
import { AppErrorBoundary } from "@/components/core/AppErrorBoundary";
import { startAppOwnedTypographyNormalization } from "@/lib/appOwnedTypography";
import { startLargeHeadingTypography } from '@/lib/largeHeadingTypography';
import {startSoftInterfaceBorders} from '@/lib/softInterfaceBorders';
import {
  loadAccountRoute,
  loadAdminRoute,
  loadDashboardRoute,
  loadUpgradeCheckoutRoute,
  preloadAuthenticatedDestination,
} from '@/lib/authenticatedRoutePreload';
// Route entry points stay isolated so authenticated users never download the
// marketing site or guest media uploader before the dashboard can render.
const CeremonyFloorPlanShareView = lazy(() => import('./pages/CeremonyFloorPlanShareView'));
const Landing = lazy(() => import("./pages/Landing").then(m => ({ default: m.Landing })));
const NotFound = lazy(() => import("./pages/NotFound"));
const LiveStreamingPreview = import.meta.env.DEV && flags.liveStreamingPreview ? lazy(() => import('./pages/LiveStreamingPreview')) : null;
const GuestMediaUpload = lazy(() => import("./pages/GuestMediaUpload").then(m => ({ default: m.GuestMediaUpload })));
const GalleryLiveView = lazy(() => import("./pages/GalleryLiveView"));
const GuestVideoWishes = lazy(loadVideoWishesRoute);
const GuestVideoGuestbook = lazy(() => import("./pages/GuestVideoGuestbook"));
const GuestPhotoBooth = lazy(() => import("./pages/GuestPhotoBooth"));
// Lazy: split everything else into separate chunks for instant initial load
const Dashboard = lazy(() => loadDashboardRoute().then(m => ({ default: m.Dashboard })));
const Account = lazy(() => loadAccountRoute().then(m => ({ default: m.Account })));
const AccountRecovery = lazy(() => import("./pages/AccountRecovery"));
const AcceptTeamInvitation = lazy(() => import("./pages/AcceptTeamInvitation").then(m => ({ default: m.AcceptTeamInvitation })));
const Admin = lazy(() => loadAdminRoute().then(m => ({ default: m.Admin })));
const OrganiserGuestPreview = lazy(() => import('./pages/OrganiserGuestPreview'));
const GuestLookup = lazy(() => loadGuestLookupRoute().then(m => ({ default: m.GuestLookup })));
const LiveSlideshowView = lazy(() => import("./pages/LiveSlideshowView").then(m => ({ default: m.LiveSlideshowView })));
const ResetPassword = lazy(() => import("./pages/ResetPassword").then(m => ({ default: m.ResetPassword })));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy").then(m => ({ default: m.PrivacyPolicy })));
const TermsOfService = lazy(() => import("./pages/TermsOfService").then(m => ({ default: m.TermsOfService })));
const Contact = lazy(() => import("./pages/Contact").then(m => ({ default: m.Contact })));
const CookiePolicy = lazy(() => import("./pages/CookiePolicy").then(m => ({ default: m.CookiePolicy })));
const DJMCPublicView = lazy(() => import("./pages/DJMCPublicView").then(m => ({ default: m.DJMCPublicView })));
const PhotoCalloutPublicView = lazy(() => import('./pages/PhotoCalloutPublicView').then(m => ({ default: m.PhotoCalloutPublicView })));
const RunningSheetPublicView = lazy(() => import("./pages/RunningSheetPublicView").then(m => ({ default: m.RunningSheetPublicView })));
const SeatingChartPublicView = lazy(() => import("./pages/SeatingChartPublicView").then(m => ({ default: m.SeatingChartPublicView })));
const ReceptionFloorPlanShareView = lazy(() => import("./pages/ReceptionFloorPlanShareView").then(m => ({ default: m.ReceptionFloorPlanShareView })));
const VenueFloorPlanUpload = lazy(() => import('./pages/VenueFloorPlanUpload'));
const VenueDirectory = lazy(() => import("./pages/VenueDirectory").then(m => ({ default: m.VenueDirectory })));
const VenueDetail = lazy(() => import("./pages/VenueDetail").then(m => ({ default: m.VenueDetail })));
const PaymentSuccess = lazy(() => import("./pages/PaymentSuccess").then(m => ({ default: m.PaymentSuccess })));
const UpgradeCheckout = lazy(() => loadUpgradeCheckoutRoute().then(m => ({ default: m.UpgradeCheckout })));
const QRRedirect = lazy(() => import("./pages/QRRedirect").then(m => ({ default: m.QRRedirect })));
const GuidedEventSetup = lazy(() => import("./components/Onboarding/GuidedEventSetup").then(m => ({ default: m.GuidedEventSetup })));

const productRoutes = () => import("./pages/products/PublicProductRoutes");
const ProductMyEvents = lazy(() => productRoutes().then(m => ({ default: m.ProductMyEvents })));
const ProductEventBudgetPlanner = lazy(() => productRoutes().then(m => ({ default: m.ProductEventBudgetPlanner })));
const ProductTables = lazy(() => productRoutes().then(m => ({ default: m.ProductTables })));
const ProductGuestList = lazy(() => productRoutes().then(m => ({ default: m.ProductGuestList })));
const ProductQrCodeSeatingChart = lazy(() => productRoutes().then(m => ({ default: m.ProductQrCodeSeatingChart })));
const ProductSeatingChartSigns = lazy(() => productRoutes().then(m => ({ default: m.ProductSeatingChartSigns })));
const ProductInvitationsCards = lazy(() => productRoutes().then(m => ({ default: m.ProductInvitationsCards })));
const ProductNamePlaceCards = lazy(() => productRoutes().then(m => ({ default: m.ProductNamePlaceCards })));
const ProductFullSeatingChart = lazy(() => productRoutes().then(m => ({ default: m.ProductFullSeatingChart })));
const ProductFloorPlan = lazy(() => productRoutes().then(m => ({ default: m.ProductFloorPlan })));
const ProductIndividualTableCharts = lazy(() => productRoutes().then(m => ({ default: m.ProductIndividualTableCharts })));
const ProductDietaryRequirements = lazy(() => productRoutes().then(m => ({ default: m.ProductDietaryRequirements })));
const ProductPhotoGroupList = lazy(() => productRoutes().then(m => ({ default: m.ProductPhotoGroupList })));
const ProductRunningSheet = lazy(() => productRoutes().then(m => ({ default: m.ProductRunningSheet })));
const ProductLiveSlideshow = lazy(() => productRoutes().then(m => ({ default: m.ProductLiveSlideshow })));
const ProductDjMcQuestionnaire = lazy(() => productRoutes().then(m => ({ default: m.ProductDjMcQuestionnaire })));
const ProductPhotoVideoSharing = lazy(() => productRoutes().then(m => ({ default: m.ProductPhotoVideoSharing })));
const eventRoutes = () => import("./pages/events/PublicEventRoutes");
const EventsIndex = lazy(() => eventRoutes().then(m => ({ default: m.EventsIndex })));
const EventWeddings = lazy(() => eventRoutes().then(m => ({ default: m.EventWeddings })));
const EventEngagements = lazy(() => eventRoutes().then(m => ({ default: m.EventEngagements })));
const EventBirthdaysParties = lazy(() => eventRoutes().then(m => ({ default: m.EventBirthdaysParties })));
const EventCorporateEvents = lazy(() => eventRoutes().then(m => ({ default: m.EventCorporateEvents })));
const EventChristmasSeasonal = lazy(() => eventRoutes().then(m => ({ default: m.EventChristmasSeasonal })));
const EventMemorials = lazy(() => eventRoutes().then(m => ({ default: m.EventMemorials })));
const Blog = lazy(() => import("./pages/Blog").then(m => ({ default: m.Blog })));
const BlogPost = lazy(() => import("./pages/BlogPost").then(m => ({ default: m.BlogPost })));
const HowItWorks = lazy(() => import("./pages/HowItWorks").then(m => ({ default: m.HowItWorks })));
const Pricing = lazy(() => import("./pages/Pricing").then(m => ({ default: m.Pricing })));
const Faq = lazy(() => import("./pages/Faq").then(m => ({ default: m.Faq })));
const Products = lazy(() => import("./pages/Products").then(m => ({ default: m.Products })));
const Unsubscribe = lazy(() => import("./pages/Unsubscribe"));
import { PaymentProcessingProvider, usePaymentProcessing } from "@/contexts/PaymentProcessingContext";
import { PaymentProcessingOverlay } from "@/components/Checkout/PaymentProcessingOverlay";
import {
  DashboardLoadingScreen,
  getDashboardLoadingAppearance,
} from "@/components/Dashboard/DashboardLoadingScreen";
import { AuthenticatedSessionProvider } from '@/contexts/AuthenticatedSessionContext';
import { AuthenticatedRouteGate } from '@/components/auth/AuthenticatedRouteGate';
import { PrelaunchAccessGate } from '@/components/auth/PrelaunchAccessGate';
import { getAnalyticsPagePath } from '@/lib/analyticsPath';
import { scrollPageToTop } from '@/lib/pageScroll';
import {
  LegacyLiveSlideshowViewRedirect,
  PreserveLocationRedirect,
} from '@/components/routing/PreserveLocationRedirect';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

// Lightweight skeleton fallback for lazy routes — never a blank screen.
const RouteFallback = () => {
  const { pathname, search } = useLocation();
  const isAccountCentre = pathname === '/account' || pathname.startsWith('/account/');

  if (pathname.startsWith('/dashboard') || isAccountCentre) {
    return (
      <DashboardLoadingScreen
        appearance={isAccountCentre ? 'core' : getDashboardLoadingAppearance(pathname, search)}
        title={isAccountCentre ? 'Opening Account Centre…' : undefined}
        description={isAccountCentre ? 'Please wait while we prepare your account.' : undefined}
      />
    );
  }

  return (
    <div className="ww-application-background min-h-screen w-full animate-pulse" aria-hidden="true">
      <div className="h-14 w-full bg-muted/40" />
      <div className="mx-auto mt-8 max-w-5xl space-y-4 px-4">
        <div className="h-8 w-2/3 rounded bg-muted/50" />
        <div className="h-4 w-1/2 rounded bg-muted/40" />
        <div className="h-64 w-full rounded-xl bg-muted/30" />
      </div>
    </div>
  );
};

// Single global overlay mount — never unmounts/remounts, animation never resets.
const GlobalPaymentOverlay = () => {
  const { processing } = usePaymentProcessing();
  if (!processing) return null;
  return <PaymentProcessingOverlay />;
};

const AuthenticatedRouteScope = () => {
  const { pathname } = useLocation();
  useEffect(() => { preloadAuthenticatedDestination(pathname); }, [pathname]);
  return (
    <PrelaunchAccessGate>
      <AuthenticatedSessionProvider>
        <AuthenticatedRouteGate />
      </AuthenticatedSessionProvider>
    </PrelaunchAccessGate>
  );
};

// Scroll to top on route change
const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    scrollPageToTop();
  }, [pathname]);
  return null;
};

// Track page views on route changes for GA4
const RouteTracker = () => {
  const location = useLocation();
  useEffect(() => {
    const w = window as Window & { gtag?: (...args: unknown[]) => void };
    if (location.pathname.startsWith('/organiser-preview/')) return;
    if (typeof w.gtag === 'function') {
      w.gtag('event', 'page_view', {
        page_path: getAnalyticsPagePath(location.pathname, location.search),
        page_title: document.title,
      });
    }
  }, [location]);
  return null;
};

const App = () => {
  useEffect(() => startAppOwnedTypographyNormalization(), []);
  useEffect(() => startLargeHeadingTypography(), []);
  useEffect(() => startSoftInterfaceBorders(), []);

  return (
    <QueryClientProvider client={queryClient}>
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <AppErrorBoundary>
        <CurrencyProvider>
        <PaymentProcessingProvider>
        <BrowserRouter>
          <PublicMusicProvider>
          <ScrollToTop />
          <DashboardInterfaceStyleScope />
          <RouteTracker />
          <PublicMotion />
          <Toaster />
          <Sonner />
          <GlobalPaymentOverlay />
          <PublicLanguageBoundary fallback={<RouteFallback />}>
          <Suspense fallback={<RouteFallback />}>
          <Routes>
          {import.meta.env.DEV && <Route path="/dev/live-streaming" element={LiveStreamingPreview ? <LiveStreamingPreview /> : <Navigate to="/dashboard?tab=dashboard" replace />} />}
          <Route path="/gallery/:token" element={<GuestMediaUpload />} />
          <Route path="/gallery-live/:token" element={<GalleryLiveView />} />
          <Route path="/gallery/:token/slideshow" element={<GalleryLiveView />} />
          <Route path="/s/:eventSlug/video-wishes" element={<GuestVideoWishes />} />
            <Route path="/gallery-guestbook/:token" element={<GuestVideoGuestbook />} />
          <Route path="/gallery-photobooth/:token" element={<GuestPhotoBooth />} />
          {/* Invitation review grants no planning access. The Edge workflow
              verifies the invited email and owner's entitlement before acceptance. */}
          <Route path="/accept-team-invitation" element={<AcceptTeamInvitation />} />
          <Route path="/" element={<Landing />} />
          <Route element={<AuthenticatedRouteScope />}>
            <Route path="/onboarding/event-setup" element={<GuidedEventSetup />} />
            <Route path="/organiser-preview/:eventId/:previewMode" element={<OrganiserGuestPreview />} />
            <Route path="/dashboard/*" element={<Dashboard />} />
            <Route path="/account/:section?" element={<Account />} />
            <Route path="/admin/:section?" element={<Admin />} />
            <Route path="/dashboard/photo-video-gallery/audio-guestbook" element={<Navigate to="/dashboard/photo-video-gallery/digital-guestbook" replace />} />
            <Route path="/dashboard/photo-video-gallery/upload-photos-videos" element={<Navigate to="/dashboard/photo-video-gallery/photo-video-sharing" replace />} />
            <Route path="/dashboard/photo-video-gallery/photo-booth" element={<Navigate to="/dashboard/photo-video-gallery/digital-photo-booth" replace />} />
            <Route path="/dashboard/photo-video-gallery/guestbook-text-message" element={<Navigate to="/dashboard/photo-video-gallery/digital-guestbook" replace />} />
            <Route path="/dashboard/photo-video-gallery/guestbook-voice-message" element={<Navigate to="/dashboard/photo-video-gallery/digital-guestbook" replace />} />
            <Route path="/dashboard/upgrade" element={<Navigate to="/account/plan-billing" replace />} />
            <Route path="/dashboard/upgrade/checkout" element={<UpgradeCheckout />} />
          </Route>
          <Route path="/account-recovery" element={<PrelaunchAccessGate><AccountRecovery /></PrelaunchAccessGate>} />
          {/* Minimal checkout only; backend verifies Auth/master/holds/expiry.
              Kept outside planning scope so an expired account can renew without
              mounting customer planning data or bypassing its access gates. */}
          <Route path="/account-renewal-checkout" element={<PrelaunchAccessGate><UpgradeCheckout /></PrelaunchAccessGate>} />
          {/* Running Sheet is now a dashboard tab, no standalone route */}
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/privacy" element={<PrivacyPolicy />} />
          <Route path="/terms" element={<TermsOfService />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/cookies" element={<CookiePolicy />} />
          {/* Guest seating lookup */}
          {/* SEO landing pages */}
          <Route path="/how-it-works" element={<HowItWorks />} />
          <Route path="/features" element={<Navigate to="/products" replace />} />
          <Route path="/pricing" element={<Pricing />} />
          <Route path="/faq" element={<Faq />} />
          {/* Feature pages — replaced by clean root URLs (redirects below) */}
          {/* Products index page */}
          <Route path="/products" element={<Products />} />
          <Route path="/events" element={<EventsIndex />} />
          <Route path="/events/weddings" element={<EventWeddings />} />
          <Route path="/events/engagements" element={<EventEngagements />} />
          <Route path="/events/birthdays-parties" element={<EventBirthdaysParties />} />
          <Route path="/events/corporate-events" element={<EventCorporateEvents />} />
          <Route path="/events/christmas-seasonal-events" element={<EventChristmasSeasonal />} />
          <Route path="/events/memorials-celebrations-of-life" element={<EventMemorials />} />
          {/* Clean root-level product pages (canonical, indexable) */}
          <Route path="/my-events" element={<ProductMyEvents />} />
          <Route path="/event-budget-planner" element={<ProductEventBudgetPlanner />} />
          <Route path="/tables" element={<ProductTables />} />
          <Route path="/guest-list" element={<ProductGuestList />} />
          <Route path="/qr-code-seating-chart" element={<ProductQrCodeSeatingChart />} />
          <Route path="/seating-chart-signs" element={<ProductSeatingChartSigns />} />
          <Route path="/invitations-cards" element={<ProductInvitationsCards />} />
          <Route path="/name-place-cards" element={<ProductNamePlaceCards />} />
          <Route path="/full-seating-chart" element={<ProductFullSeatingChart />} />
          <Route path="/floor-plan" element={<ProductFloorPlan />} />
          <Route path="/individual-table-charts" element={<ProductIndividualTableCharts />} />
          <Route path="/dietary-requirements" element={<ProductDietaryRequirements />} />
          <Route path="/running-sheet" element={<ProductRunningSheet />} />
          <Route path="/photo-group-list" element={<ProductPhotoGroupList />} />
          <Route path="/live-slideshow" element={<ProductLiveSlideshow />} />
          <Route path="/kiosk-live-view" element={<PreserveLocationRedirect to="/live-slideshow" />} />
          <Route path="/dj-mc-questionnaire" element={<ProductDjMcQuestionnaire />} />
          <Route path="/photo-video-sharing" element={<ProductPhotoVideoSharing />} />
          {/* Legacy /products/* — permanent client redirects to clean URLs */}
          <Route path="/products/my-events" element={<Navigate to="/my-events" replace />} />
          <Route path="/products/event-budget-planner" element={<Navigate to="/event-budget-planner" replace />} />
          <Route path="/products/tables" element={<Navigate to="/tables" replace />} />
          <Route path="/products/guest-list" element={<Navigate to="/guest-list" replace />} />
          <Route path="/products/qr-code-seating-chart" element={<Navigate to="/qr-code-seating-chart" replace />} />
          <Route path="/products/seating-chart-signs" element={<Navigate to="/seating-chart-signs" replace />} />
          <Route path="/products/invitations-cards" element={<Navigate to="/invitations-cards" replace />} />
          <Route path="/products/name-place-cards" element={<Navigate to="/name-place-cards" replace />} />
          <Route path="/products/full-seating-chart" element={<Navigate to="/full-seating-chart" replace />} />
          <Route path="/products/floor-plan" element={<Navigate to="/floor-plan" replace />} />
          <Route path="/products/individual-table-charts" element={<Navigate to="/individual-table-charts" replace />} />
          <Route path="/products/dietary-requirements" element={<Navigate to="/dietary-requirements" replace />} />
          <Route path="/products/running-sheet" element={<Navigate to="/running-sheet" replace />} />
          <Route path="/running-sheet-product" element={<Navigate to="/running-sheet" replace />} />
          <Route path="/products/kiosk-live-view" element={<PreserveLocationRedirect to="/live-slideshow" />} />
          <Route path="/products/dj-mc-questionnaire" element={<Navigate to="/dj-mc-questionnaire" replace />} />
          <Route path="/products/photo-video-sharing" element={<Navigate to="/photo-video-sharing" replace />} />
          {/* Legacy /features/* — permanent client redirects to clean URLs */}
          <Route path="/features/events" element={<Navigate to="/my-events" replace />} />
          <Route path="/features/guest-list" element={<Navigate to="/guest-list" replace />} />
          <Route path="/features/seating" element={<Navigate to="/tables" replace />} />
          <Route path="/features/qr-seating" element={<Navigate to="/qr-code-seating-chart" replace />} />
          <Route path="/features/invitations" element={<Navigate to="/invitations-cards" replace />} />
          <Route path="/features/place-cards" element={<Navigate to="/name-place-cards" replace />} />
          <Route path="/features/table-charts" element={<Navigate to="/individual-table-charts" replace />} />
          <Route path="/features/floor-plan" element={<Navigate to="/floor-plan" replace />} />
          <Route path="/features/dietary" element={<Navigate to="/dietary-requirements" replace />} />
          <Route path="/features/full-seating" element={<Navigate to="/full-seating-chart" replace />} />
          <Route path="/features/kiosk" element={<PreserveLocationRedirect to="/live-slideshow" />} />
          <Route path="/features/dj-mc" element={<Navigate to="/dj-mc-questionnaire" replace />} />
          <Route path="/features/planning" element={<Navigate to="/running-sheet" replace />} />
          <Route path="/features/running-sheet" element={<Navigate to="/running-sheet" replace />} />
          {/* Blog */}
          <Route path="/blog" element={<Blog />} />
          <Route path="/blog/:slug" element={<BlogPost />} />
          <Route path="/s/:eventSlug" element={<GuestLookup />} />
          {/* Guest lookup Live Slideshow (separate from the Photo & Video Sharing slideshow). */}
          <Route path="/live-slideshow/:eventSlug" element={<LiveSlideshowView />} />
          <Route path="/kiosk/:eventSlug" element={<LegacyLiveSlideshowViewRedirect />} />
          {/* DJ-MC Questionnaire public view */}
          <Route path="/dj-mc/:eventSlug/:token" element={<DJMCPublicView />} />
          <Route path="/dj-mc/:token" element={<DJMCPublicView />} />
          <Route path="/djmc/:eventSlug/:token" element={<DJMCPublicView />} />
          <Route path="/djmc/:token" element={<DJMCPublicView />} />
          {/* Running Sheet public view (vendor share links) — moved off /running-sheet so SEO page is canonical */}
          <Route path="/shared-photo-callout-cards/:eventSlug/:token" element={<PhotoCalloutPublicView />} />
          <Route path="/shared-photo-callout-cards/:token" element={<PhotoCalloutPublicView />} />
          <Route path="/shared-running-sheet/:eventSlug/:token" element={<RunningSheetPublicView />} />
          <Route path="/shared-running-sheet/:token" element={<RunningSheetPublicView />} />
          {/* Backward-compat for previously issued share links */}
          <Route path="/running-sheet/:eventSlug/:token" element={<RunningSheetPublicView />} />
          <Route path="/running-sheet/:token" element={<RunningSheetPublicView />} />
          {/* Seating chart public view */}
          <Route path="/seating-chart/:token" element={<SeatingChartPublicView />} />
          {/* Reception floor plan read-only share view */}
          <Route path="/share/ceremony/:token" element={<CeremonyFloorPlanShareView />} />
          <Route path="/share/reception/:token" element={<ReceptionFloorPlanShareView />} />
          {/* Public venue floor plan directory */}
          <Route path="/venue-floor-plan-upload" element={<VenueFloorPlanUpload />} />
          <Route path="/venues" element={<VenueDirectory />} />
          <Route path="/venues/:id" element={<VenueDetail />} />
          {/* Dynamic QR code redirect */}
          <Route path="/qr/:code" element={<QRRedirect />} />
           {/* Payment success */}
          <Route path="/payment-success" element={<PaymentSuccess />} />
          {/* Email unsubscribe */}
          <Route path="/unsubscribe" element={<Unsubscribe />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
          </Routes>
          </Suspense>
          </PublicLanguageBoundary>
          </PublicMusicProvider>
        </BrowserRouter>
        </PaymentProcessingProvider>
        </CurrencyProvider>
      </AppErrorBoundary>
    </ThemeProvider>
    </QueryClientProvider>
  );
};

export default App;
