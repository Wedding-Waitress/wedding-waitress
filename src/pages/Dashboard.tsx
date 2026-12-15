import { flags } from '@/lib/featureFlags';
import { getHeadParticipantReconciliationOrder, getHeadTableDisplayName, getEventCelebrationType, getPrimaryGuestIds } from '@/lib/headTable';
import { isHeadTableMoveActive } from '@/lib/headTableMovePersistence';
import { normalizeEventHeadTableNames } from '@/lib/headTableNames';
import { reconcileHeadTableParticipants } from '@/lib/headTableParticipants';
import {isTableSeatingBusy,repairMissingTableSeats} from '@/lib/tableSeatingPersistence';
import {notifyTrialTableLimit}from'@/lib/trialUpgrade';
import {withTrialUpgradeChoice}from'@/components/Subscription/TrialUpgradeController';
import React, { useState, useEffect, useMemo, useRef, useCallback, lazy, Suspense, useDeferredValue } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { StatsBar } from "@/components/Dashboard/StatsBar";
import { AppSidebar } from "@/components/Dashboard/AppSidebar";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import myEventsStyles from "@/components/Dashboard/MyEventsPage.module.css";
import dashboardOverviewStyles from "@/components/Dashboard/DashboardOverview.module.css";
import { TablesExportControls } from '@/components/Dashboard/Tables/TablesExportControls';
import { TableCard } from "@/components/Dashboard/TableCard";
import { SortableTablesGrid } from "@/components/Dashboard/Tables/SortableTablesGrid";
import { UnassignedGuestsPanel } from "@/components/Dashboard/Tables/UnassignedGuestsPanel";
import { BulkMoveBar } from "@/components/Dashboard/Tables/BulkMoveBar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/enhanced-button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Calendar, Users, MapPin, QrCode, Mail, Heart, Settings, TrendingUp, Plus, Printer, Undo2, TableProperties, CircleAlert, CalendarDays } from "lucide-react";
import { normalizeRsvp } from '@/lib/rsvp';
import { useEvents } from '@/hooks/useEvents';
import { useSelectedEvent } from '@/hooks/useSelectedEvent';
import { useTables, TableWithGuestCount } from '@/hooks/useTables';
import { useRealtimeGuests } from '@/hooks/useRealtimeGuests';
import { useRealtimeTables } from '@/hooks/useRealtimeTables';
import { useUndoStack } from '@/hooks/useUndoStack';
import { useToast } from '@/hooks/use-toast';
import { SeoHead } from '@/components/SEO/SeoHead';
import { DashboardLoadingScreen, getDashboardLoadingAppearance } from '@/components/Dashboard/DashboardLoadingScreen';
import pageSpacingStyles from './DashboardPageSpacing.module.css';
import tablesPageStyles from './TablesPage.module.css';
import qrCodePageStyles from '@/components/Dashboard/QRCode/QRCodeSeatingChart.module.css';
import guestListStyles from '@/components/Dashboard/GuestListTable.module.css';
import signagePageStyles from '@/components/Dashboard/Signage/SignagePage.module.css';
import invitationsPageStyles from '@/components/Dashboard/Invitations/InvitationsPage.module.css';
import placeCardsPageStyles from '@/components/Dashboard/PlaceCards/PlaceCardsPage.module.css';
import individualTableChartStyles from '@/components/Dashboard/IndividualTableChart/IndividualTableChartPage.module.css';
import kitchenDietaryStyles from '@/components/Dashboard/QRCode/KitchenDietaryChartPage.module.css';
import fullSeatingChartStyles from '@/components/Dashboard/FullSeatingChart/FullSeatingChartPage.module.css';
import photoVideoManagementStyles from '@/components/Dashboard/PhotoVideoGallery/photoVideoSharingManagement.module.css';

// Lazy-loaded tab pages for faster initial load
const loadBudgetDashboard = () => import('@/components/Dashboard/DashboardOverview');
const DashboardOverview = lazy(() => loadBudgetDashboard().then(m => ({ default: m.DashboardOverview })));
const MyEventsPage = lazy(() => import('@/components/Dashboard/MyEventsPage').then(m => ({ default: m.MyEventsPage })));
const GuestListTable = lazy(() => import('@/components/Dashboard/GuestListTable').then(m => ({ default: m.GuestListTable })));
const CreateTableModal = lazy(() => import('@/components/Dashboard/CreateTableModal').then(m => ({ default: m.CreateTableModal })));
const QRCodeSeatingChart = lazy(() => import('@/components/Dashboard/QRCode/QRCodeSeatingChart').then(m => ({ default: m.QRCodeSeatingChart })));
const QRCodeFeatureGrid = lazy(() => import('@/components/Dashboard/QRCode/QRCodeFeatureGrid').then(m => ({ default: m.QRCodeFeatureGrid })));
const KitchenDietaryChart = lazy(() => import('@/components/Dashboard/QRCode/KitchenDietaryChart').then(m => ({ default: m.KitchenDietaryChart })));
const SignagePage = lazy(() => import('@/components/Dashboard/Signage/SignagePage').then(m => ({ default: m.SignagePage })));
const PlaceCardsPage = lazy(() => import('@/components/Dashboard/PlaceCards/PlaceCardsPage').then(m => ({ default: m.PlaceCardsPage })));
const FullSeatingChartPage = lazy(() => import('@/components/Dashboard/FullSeatingChart/FullSeatingChartPage').then(m => ({ default: m.FullSeatingChartPage })));
const IndividualTableSeatingChartPage = lazy(() => import('@/components/Dashboard/IndividualTableChart/IndividualTableSeatingChartPage').then(m => ({ default: m.IndividualTableSeatingChartPage })));
const LiveSlideshowSetup = lazy(() => import('@/components/Dashboard/LiveSlideshow/LiveSlideshowSetup').then(m => ({ default: m.LiveSlideshowSetup })));
const FloorPlanPage = lazy(() => import('@/components/Dashboard/FloorPlan').then(m => ({ default: m.FloorPlanPage })));
const PhotoCalloutPage = lazy(() => import('@/components/Dashboard/PhotoCallout/PhotoCalloutPage').then(m => ({ default: m.PhotoCalloutPage })));
const RunningSheetPage = lazy(() => import('@/components/Dashboard/RunningSheet').then(m => ({ default: m.RunningSheetPage })));
const DJMCQuestionnairePage = lazy(() => import('@/components/Dashboard/DJMCQuestionnaire').then(m => ({ default: m.DJMCQuestionnairePage })));
const InvitationsPage = lazy(() => import('@/components/Dashboard/Invitations/InvitationsPage').then(m => ({ default: m.InvitationsPage })));
const PhotoVideoGalleryPage = lazy(() => import('@/components/Dashboard/PhotoVideoGallery').then(m => ({ default: m.PhotoVideoGalleryPage })));
const Account = lazy(() => import('@/pages/Account').then(m => ({ default: m.Account })));
const GalleryUploadFeaturePage = lazy(() => import('@/pages/GalleryUploadFeaturePage').then(m => ({ default: m.GalleryUploadFeaturePage })));
const GalleryViewFeaturePage = lazy(() => import('@/pages/GalleryViewFeaturePage').then(m => ({ default: m.GalleryViewFeaturePage })));
const GalleryPhotoBoothFeaturePage = lazy(() => import('@/pages/GalleryPhotoBoothFeaturePage').then(m => ({ default: m.GalleryPhotoBoothFeaturePage })));
const GalleryTextGuestbookFeaturePage = lazy(() => import('@/pages/GalleryTextGuestbookFeaturePage').then(m => ({ default: m.GalleryTextGuestbookFeaturePage })));
const UpgradePlanModal = lazy(() => import('@/components/Subscription/UpgradePlanModal').then(m => ({ default: m.UpgradePlanModal })));
const GallerySlideshowFeaturePage = lazy(() => import('@/pages/GallerySlideshowFeaturePage').then(m => ({ default: m.GallerySlideshowFeaturePage })));
const LiveStreamingPage = import.meta.env.DEV && flags.liveStreamingPreview ? lazy(() => import('@/components/Dashboard/LiveStreaming/LiveStreamingPage').then(m => ({ default: m.LiveStreamingPage }))) : null;

// Feature flags removed — Running Sheet always enabled
import { supabase } from '@/integrations/supabase/client';
import { AppErrorBoundary } from '@/components/core/AppErrorBoundary';
import { PlanExpiredModal } from '@/components/Dashboard/PlanExpiredModal';
import { useUserPlan } from '@/hooks/useUserPlan';
import { ExpiryWarningBanner } from '@/components/Dashboard/ExpiryWarningBanner';
import { useDashboardSession } from '@/hooks/useDashboardSession';
import { allowSpeculativeRouteLoading, scheduleIdleWork, loadAccountRoute } from '@/lib/authenticatedRoutePreload';
import { preloadAllDashboardPages, preloadDashboardPage } from '@/lib/dashboardPagePreload';
import { calculateDashboardSeatStats } from '@/lib/dashboardSeatStats';
import { effectiveEventGuestLimit, isTrialGuestPlan } from '@/lib/guestEntitlement';
import { useRsvpPurchase } from '@/hooks/useRsvpPurchase';

/* Organiser pages that use the standardised 1px #472c1d neutral border pass.
   Photo & Video Sharing and its workspaces are intentionally excluded. */
const BROWN_OUTLINE_TABS = new Set([
  'dashboard',
  'my-events',
  'table-list',
  'guest-list',
  'qr-code',
  'signage',
  'invitations',
  'place-cards',
  'individual-table-chart',
  'floor-plan',
  'dietary-chart',
  'full-seating-chart',
  'live-slideshow',
  'dj-mc-questionnaire',
  'running-sheet',
  'photo-callout-cards',
]);

/* These redesigned workspaces share one shell-level espresso surface. Keeping the
   background on <main> lets it cover viewport padding and all overflowing content. */
const ESPRESSO_FULL_PAGE_TABS = new Set([
  'signage',
  'invitations',
  'place-cards',
  'individual-table-chart',
  'dietary-chart',
]);

const DashboardPageSkeleton = () => (
  <div
    className="grid min-h-[18rem] grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
    role="status"
    aria-label="Loading selected dashboard page"
    aria-live="polite"
  >
    {Array.from({ length: 3 }, (_, index) => (
      <div
        key={index}
        className="min-h-40 animate-pulse rounded-2xl border border-[#d8bc91]/25 bg-[#2a160f]/55"
        aria-hidden="true"
      />
    ))}
  </div>
);

const DashboardContent = () => {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const isPhotoVideoWorkspace = location.pathname.startsWith('/dashboard/photo-video-gallery/');
  const requestedTab = isPhotoVideoWorkspace ? 'photo-video-gallery' : searchParams.get('tab') || 'my-events';
  const archivedStreamingTab = requestedTab === 'live-streaming' && !flags.liveStreamingPreview;
  const urlTab = archivedStreamingTab ? 'dashboard' : requestedTab === 'kiosk-live-view' ? 'live-slideshow' : requestedTab;
  // The URL is the single source of truth for navigation. Keeping a second tab
  // state caused a click to render new -> old -> new while the URL transition
  // caught up, producing the visible double jump.
  const activeTab = urlTab;
  // Keep the previous page visible while a cold lazy chunk resolves. Sidebar
  // selection still updates synchronously, so navigation feedback is immediate.
  const renderedTab = useDeferredValue(activeTab);
  
  // One click produces exactly one history update. React Router applies this
  // synchronously, so the selected sidebar item changes in the same interaction.
  const setActiveTab = useCallback((tab: string) => {
    if (tab === activeTab && location.pathname === '/dashboard') return;
    navigate(`/dashboard?tab=${encodeURIComponent(tab)}`);
  }, [activeTab, location.pathname, navigate]);

  // Canonicalise saved dashboard links without dropping event or other safe query parameters.
  useEffect(() => {
    if (isPhotoVideoWorkspace || (requestedTab !== 'kiosk-live-view' && !archivedStreamingTab)) return;
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('tab', archivedStreamingTab ? 'dashboard' : 'live-slideshow');
    navigate({ pathname: location.pathname, search: nextParams.toString(), hash: location.hash }, { replace: true });
  }, [archivedStreamingTab, isPhotoVideoWorkspace, location.hash, location.pathname, navigate, requestedTab, searchParams]);


  
  const [showCreateTableModal, setShowCreateTableModal] = useState(false);
  const [editingTable, setEditingTable] = useState<TableWithGuestCount | null>(null);
  const {
    session,
    loading: authLoading,
    error: authError,
    retry: retryAuth,
  } = useDashboardSession();
  const { plan, isTrialExpired, isStarterPlan, hasPlatformOwnerAccess } = useUserPlan();
  const [showPlanExpired, setShowPlanExpired] = useState(false);
  const [showUpgradePlanModal, setShowUpgradePlanModal] = useState(false);

  // Show plan expired modal when trial expires
  useEffect(() => {
    if (isTrialExpired && isStarterPlan) {
      setShowPlanExpired(true);
    }
  }, [isTrialExpired, isStarterPlan]);
  const {
    events,
    loading: eventsLoading,
    loaded: eventsLoaded,
    activeEventId: eventsActiveEventId,
    setActiveEventId: setEventsActiveEventId,
    createEvent,
    updateEvent,
    deleteEvent,
  } = useEvents();

  // Unified global event selection (single source of truth across all dashboard tabs).
  const {
    selectedEventId,
    selectedEvent,
    status: selectedEventStatus,
    setSelectedEventId,
  } = useSelectedEvent(events, { loading: eventsLoading || !eventsLoaded });
  // Backward-compat aliases — both names now refer to the same value.
  const globalSelectedEventId = selectedEventId;
  const setGlobalSelectedEventId = setSelectedEventId;
  const { overageGuests: purchasedGuestCapacity } = useRsvpPurchase(selectedEventId);
  const tableGuestLimit = effectiveEventGuestLimit({
    eventGuestLimit: selectedEvent?.guest_limit,
    entitledGuestLimit: plan?.guest_limit == null ? null : plan.guest_limit + purchasedGuestCapacity,
    isPlatformOwner: hasPlatformOwnerAccess,
  });

  const seatingWorkspaceEventId = renderedTab === 'table-list' || renderedTab === 'guest-list'
    ? selectedEventId
    : null;

  const {
    tables: rawTables,
    loading: tablesLoading,
    createTable,
    updateTable,
    deleteTable,
    fetchTables,
  } = useTables(seatingWorkspaceEventId);

  // Real-time guest management
  const {
    guests,
    loading: guestsLoading,
    moveGuest,
    updateGuest,
    deleteGuest,
    refetchGuests,
    reorderGuestsWithSeats,
  } = useRealtimeGuests(seatingWorkspaceEventId);

  // Link legacy participant reservations once both event-scoped collections have loaded.
  const headParticipantRepair = useMemo(() => selectedEvent && rawTables.some(table =>
    table.event_id === selectedEvent.id && getHeadParticipantReconciliationOrder({ ...table, primary_guest_ids: getPrimaryGuestIds(selectedEvent) }, guests, selectedEvent.partner1_name, selectedEvent.partner2_name)
  ), [rawTables, guests, selectedEvent]);
  const headRepairCallbacks = useRef({ fetchTables, refetchGuests });
  headRepairCallbacks.current = { fetchTables, refetchGuests };
  useEffect(() => {
    if (!seatingWorkspaceEventId || !headParticipantRepair || isHeadTableMoveActive(seatingWorkspaceEventId)||isTableSeatingBusy(seatingWorkspaceEventId)) return;
    let active = true;
    void reconcileHeadTableParticipants(seatingWorkspaceEventId).then(async changed => {
      if (changed && active) await Promise.all([headRepairCallbacks.current.fetchTables(), headRepairCallbacks.current.refetchGuests()]);
    }).catch(error => {
      console.error('Unable to reconcile Head Table participants:', error);
    });
    return () => { active = false; };
  }, [seatingWorkspaceEventId, headParticipantRepair]);

  // Undo stack for guest moves
  const { pushAction, undo, canUndo, lastAction } = useUndoStack();
  const { toast } = useToast();

  // Warm sidebar feature chunks after the first dashboard paint. Intent
  // preloading below remains the fastest path during the idle window.
  useEffect(() => {
    if (authLoading || eventsLoading || !eventsLoaded || !session) return;
    const connection = (navigator as Navigator & { connection?: Parameters<typeof allowSpeculativeRouteLoading>[0] }).connection;
    if (!allowSpeculativeRouteLoading(connection)) return;
    return scheduleIdleWork(() => {
      if (document.visibilityState === 'visible' && allowSpeculativeRouteLoading(connection)) {
        void preloadAllDashboardPages().then(() => loadAccountRoute()).catch(() => {});
      }
    });
  }, [authLoading, eventsLoading, eventsLoaded, session?.user.id]);

  // Bulk selection state
  const [selectedGuestIds, setSelectedGuestIds] = useState<Set<string>>(new Set());
  const [isBulkMoving, setIsBulkMoving] = useState(false);

  const namedTables = useMemo(() => rawTables.map(table => ({ ...table, primary_guest_ids: getPrimaryGuestIds(selectedEvent),
    name: table.event_id === selectedEvent?.id ? getHeadTableDisplayName(table, getEventCelebrationType(selectedEvent)) : table.name,
  })), [rawTables, selectedEvent]);
  const defaultNameNeedsSave = rawTables.some(table => table.event_id === selectedEvent?.id && table.name !== getHeadTableDisplayName(table, getEventCelebrationType(selectedEvent)));
  useEffect(() => {
    if (!seatingWorkspaceEventId || !defaultNameNeedsSave) return;
    let active = true;
    void normalizeEventHeadTableNames(seatingWorkspaceEventId).then(changed => { if (changed && active) return headRepairCallbacks.current.fetchTables(); })
      .catch(error => console.error('Unable to normalize the default Head Table name:', error));
    return () => { active = false; };
  }, [seatingWorkspaceEventId, defaultNameNeedsSave]);

  // Real-time tables with live guest counts
  const {
    tables,
    getGuestsForTable: getRealtimeGuestsForTable
  } = useRealtimeTables({
    tables: namedTables,
    guests,
    onRefreshTables: fetchTables
  });

  // Get selected event type (selectedEvent now comes from useSelectedEvent above)
  const selectedEventType = selectedEvent?.event_type || 'seated';
  const missingTableSeats=guests.some(guest=>guest.seat_no==null&&tables.some(table=>table.id===guest.table_id&&table.table_purpose!=='head'));
  useEffect(()=>{
    if(renderedTab!=='table-list'||!selectedEventId||tablesLoading||guestsLoading||!missingTableSeats)return;
    let active=true;
    void repairMissingTableSeats(selectedEventId,()=>active,guests.map(guest=>guest.id)).then(async changed=>{
      if(changed&&active)await Promise.all([headRepairCallbacks.current.fetchTables(),headRepairCallbacks.current.refetchGuests()]);
    }).catch(error=>{if(active)console.error('Unable to restore missing table seat numbers:',error);});
    return()=>{active=false;};
  },[renderedTab,selectedEventId,tablesLoading,guestsLoading,missingTableSeats]);

  // Get selected event for My Events countdown (use events active event)
  const selectedCountdownEvent = eventsActiveEventId ? events.find(e => e.id === eventsActiveEventId) : null;

  // Maintain a stable ref to fetchTables to avoid effect re-installs
  const fetchTablesRef = useRef(fetchTables);
  useEffect(() => {
    fetchTablesRef.current = fetchTables;
  }, [fetchTables]);

  // Listen for custom events from AddGuestModal with debounced refresh
  useEffect(() => {
    let timer: number | null = null;
    const trigger = () => {
      if (!selectedEventId) return;
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        fetchTablesRef.current?.();
        timer = null;
      }, 250);
    };
    const handleGuestAdded = () => trigger();
    const handleGuestUpdated = () => trigger();
    window.addEventListener('guest-added', handleGuestAdded);
    window.addEventListener('guest-updated', handleGuestUpdated);
    return () => {
      if (timer) window.clearTimeout(timer);
      window.removeEventListener('guest-added', handleGuestAdded);
      window.removeEventListener('guest-updated', handleGuestUpdated);
    };
  }, [selectedEventId]);

  // Handle GLOBAL event selection (used by all pages) — writes through useSelectedEvent.
  const handleGlobalEventSelect = (eventId: string) => {
    if (eventId === "no-event") return;
    setSelectedEventId(eventId);
  };
  
  // Legacy handler (for backward compatibility)
  const handleEventSelect = (eventId: string) => {
    handleGlobalEventSelect(eventId);
  };

  // Handle table operations
  const handleCreateTable = () => {
    if(!hasPlatformOwnerAccess&&isStarterPlan&&tables.length>=(plan?.table_limit??5)){notifyTrialTableLimit();return;}
    setEditingTable(null);
    setShowCreateTableModal(true);
  };
  const handleEditTable = (table: TableWithGuestCount) => {
    setEditingTable(table);
    setShowCreateTableModal(true);
  };
  const handleSaveTable = async (data: {
    name: string;
    limit_seats: number;
    notes?: string;
    table_no?: number | null;
    table_type?: 'round' | 'square' | 'long';
    table_purpose?: 'standard' | 'head';
    head_seating_order?: import('@/lib/headTable').HeadSeatEntry[];
  }) => {
    try {
      if (editingTable) {
        return await updateTable(editingTable.id, data);
      } else {
        return await createTable(data);
      }
    } catch (error) {
      // Error is handled in the modal and hooks
      return false;
    }
  };

  // Calculate real-time statistics - always use selectedEvent for consistency
  const statsData = useMemo(() => {
    // Always use selectedEvent to ensure both Tables and Guest List pages show the same stats
    const currentEvent = selectedEvent;
    const tablesCreated = tables.length;
    const { seatsCreated, seatsFilled, seatsRemaining } = calculateDashboardSeatStats(tables, guests);
    const eventGuestLimit = currentEvent?.guest_limit || 0;
    const tablesAtCapacity = tables.filter(table =>
      (table.table_purpose === 'head' ? table.head_seating_order.length : table.guest_count) >= table.limit_seats
    ).length;
    
    // RSVP statistics
    const sentInvites = guests.filter(g =>
      ['email_sent', 'sms_sent', 'both_sent'].includes(g.rsvp_invite_status || 'not_sent')
    ).length;
    const unsentInvites = guests.filter(g =>
      (g.rsvp_invite_status || 'not_sent') === 'not_sent'
    ).length;
    const respondedInvites = guests.filter(g => {
      const normalized = normalizeRsvp(g.rsvp);
      return normalized === "Attending" || normalized === "Not Attending";
    }).length;
    const unrespondedInvites = guests.filter(g => {
      const wasSent = ['email_sent', 'sms_sent', 'both_sent'].includes(g.rsvp_invite_status || 'not_sent');
      const normalized = normalizeRsvp(g.rsvp);
      return wasSent && normalized === "Pending";
    }).length;
    
    return {
      tablesCreated,
      seatsCreated,
      seatsFilled,
      seatsRemaining,
      eventGuestLimit,
      tablesAtCapacity,
      sentInvites,
      unsentInvites,
      respondedInvites,
      unrespondedInvites
    };
  }, [tables, guests, selectedEvent]);

  // Handle guest movement between tables (with optional position)
  const handleGuestMove = async (
    guestId: string, 
    sourceTableId: string | null, 
    destTableId: string | null, 
    guestName: string,
    insertAtIndex?: number
  ): Promise<boolean> => {
    const guest = guests.find(g => g.id === guestId);
    const destTable = destTableId ? tables.find(t => t.id === destTableId) : null;

    const success=await moveGuest({guestId,sourceTableId,destTableId,destTableNo:destTable?.table_no??null,guestName,insertAtIndex});
    if(success&&guest){pushAction({guestId,guestName,previousTableId:sourceTableId,previousTableNo:guest.table_no,previousSeatNo:guest.seat_no,newTableId:destTableId});}
    return success;
  };

  // Handle undo
  const handleUndo = useCallback(async () => {
    const action = undo();
    if (!action) return;
    
    const prevTable = action.previousTableId ? tables.find(t => t.id === action.previousTableId) : null;
    
    const success = await moveGuest({
      guestId: action.guestId,
      sourceTableId: action.newTableId,
      destTableId: action.previousTableId,
      destTableNo: prevTable?.table_no ?? null,
      guestName: action.guestName,
    });
    
    if(!success)return;
    toast({
      title: "Undo successful",
      description: `Moved ${action.guestName} back`,
      className: 'ww-tables-toast',
    });
  }, [undo, tables, moveGuest, toast]);

  // Ctrl+Z keyboard shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && canUndo && activeTab === 'table-list') {
        e.preventDefault();
        handleUndo();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [canUndo, handleUndo, activeTab]);

  // Bulk move handler
  const handleBulkMove = async (destTableId: string | null) => {
    if (selectedGuestIds.size === 0) return;
    setIsBulkMoving(true);
    
    const destTable = destTableId ? tables.find(t => t.id === destTableId) : null;

    let successCount = 0;
    
    for (const guestId of selectedGuestIds) {
      const guest = guests.find(g => g.id === guestId);
      if (!guest) continue;
      
      const success = await handleGuestMove(guestId, guest.table_id, destTableId, [guest.first_name, guest.last_name].filter(Boolean).join(' '));
      if (success) successCount++;
    }
    
    setSelectedGuestIds(new Set());
    setIsBulkMoving(false);
    
    toast({
      title: "Bulk move complete",
      description: `Moved ${successCount} guest${successCount !== 1 ? 's' : ''}`,
      className: 'ww-tables-toast',
    });
  };

  // Toggle guest selection
  const toggleGuestSelection = (guestId: string) => {
    setSelectedGuestIds(prev => {
      const next = new Set(prev);
      if (next.has(guestId)) {
        next.delete(guestId);
      } else {
        next.add(guestId);
      }
      return next;
    });
  };

  // Handle reordering guests within a table
  const handleReorderGuests = async (tableId:string,orderedGuestIds:string[]):Promise<boolean> => reorderGuestsWithSeats(tableId,orderedGuestIds);
  const handleCloseModal = () => {
    setShowCreateTableModal(false);
    setEditingTable(null);
  };

  // Content for different tabs
  const renderTabContent = (tabId: string) => {
    const workspaceSelection = {
      selectedEventId,
      selectedEvent,
      selectionStatus: selectedEventStatus,
    };
    if (isPhotoVideoWorkspace) {
      switch (location.pathname) {
        case '/dashboard/photo-video-gallery/photo-video-sharing':
          return <GalleryUploadFeaturePage key={selectedEventId || 'no-event'} {...workspaceSelection} />;
        case '/dashboard/photo-video-gallery/gallery-view':
          return <GalleryViewFeaturePage key={selectedEventId || 'no-event'} {...workspaceSelection} />;
        case '/dashboard/photo-video-gallery/digital-photo-booth':
          return <GalleryPhotoBoothFeaturePage key={selectedEventId || 'no-event'} {...workspaceSelection} />;
        case '/dashboard/photo-video-gallery/digital-guestbook':
          return <GalleryTextGuestbookFeaturePage key={selectedEventId || 'no-event'} {...workspaceSelection} />;
        case '/dashboard/photo-video-gallery/live-slideshow':
          return <GallerySlideshowFeaturePage key={selectedEventId || 'no-event'} {...workspaceSelection} />;
        default:
          return <PhotoVideoGalleryPage selectedEventId={globalSelectedEventId} onEventSelect={handleGlobalEventSelect} events={events} eventsLoading={eventsLoading} />;
      }
    }

    switch (tabId) {
      case 'dashboard':
        return (
          <DashboardOverview
            events={events}
            eventsLoading={eventsLoading || !eventsLoaded}
            selectedEventId={selectedEventId}
            onEventSelect={setSelectedEventId}
            onNavigateToTab={(tabId, eventId) => {
              if (eventId) setSelectedEventId(eventId);
              handleTabChange(tabId);
            }}
          />
        );
      case 'my-events':
        return <MyEventsPage
          events={events}
          loading={eventsLoading}
          activeEventId={eventsActiveEventId}
          setActiveEventId={setEventsActiveEventId}
          createEvent={createEvent}
          updateEvent={updateEvent}
          deleteEvent={deleteEvent}
          onNavigateToTab={handleTabChange}
        />;
      case 'guest-list':
        return (
          <>
            <SeoHead
              title="Guest List & RSVP | Wedding Waitress"
              description="Easily manage your wedding guest list, track RSVPs, organise guests, and send invitations via email or SMS. The simplest way to stay organised for your big day."
              noIndex
            />
            <GuestListTable
              selectedEventId={selectedEventId}
              onEventSelect={handleEventSelect}
              onNavigateToTables={() => setActiveTab('table-list')}
              events={events}
              loading={eventsLoading}
              updateEvent={updateEvent}
              guests={guests}
              guestsLoading={guestsLoading}
              updateGuest={updateGuest}
              deleteGuest={deleteGuest}
              refetchGuests={refetchGuests}
              tables={rawTables}
              tablesLoading={tablesLoading}
              fetchTables={fetchTables}
            />
          </>
        );
      case 'table-list': {
        const tablesSeo = (
          <SeoHead
            title="Tables Planner | Create & Manage Wedding Tables Easily"
            description="Create and manage your wedding or event tables with ease. Add tables, set guest limits, rename tables, and organise seating effortlessly with Wedding Waitress."
            noIndex
          />
        );
        if (selectedEventType === 'cocktail') {
          return (
            <div className={tablesPageStyles.page}>
              {tablesSeo}
            <Card className={`ww-box ${tablesPageStyles.unavailablePanel}`}>
              <CardHeader className="flex flex-col gap-4 pb-6">
                {/* Event Selector */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                    <label className="text-sm font-medium text-foreground whitespace-nowrap">
                      Choose Event:
                    </label>
                    <Select value={globalSelectedEventId || "no-event"} onValueChange={handleGlobalEventSelect}>
                    <SelectTrigger className={`w-full sm:w-[300px] border-primary focus:ring-primary [&>span]:font-bold [&>span]:text-[#967A59] ${tablesPageStyles.eventField}`}>
                        <SelectValue placeholder="Choose Event" />
                      </SelectTrigger>
                      <SelectContent className={`bg-popover border-border z-50 ${tablesPageStyles.eventMenu}`}>
                        {events.length > 0 ? events.map(event => (
                          <SelectItem key={event.id} value={event.id}>
                            <div className="flex items-center space-x-2">
                              <Calendar className="w-4 h-4" />
                              <span>{event.name}</span>
                            </div>
                          </SelectItem>
                        )) : (
                          <SelectItem value="no-events" disabled>
                            {eventsLoading ? "Loading events..." : "No events found"}
                          </SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="text-center py-8">
              <CardTitle className="mb-2">Table Management Unavailable For This Event</CardTitle>
              <CardDescription className="text-base">
                This is a cocktail stand-up event. Table creation and seating charts are disabled. You can change this in my events page.
              </CardDescription>
              </CardContent>
            </Card>
            </div>
          );
        }
        return <div className={`space-y-6 ${tablesPageStyles.page}`}>
            {tablesSeo}
            <Card className={`border border-primary shadow-[0_4px_20px_-4px_rgba(0,0,0,0.15)] ${tablesPageStyles.setupPanel}`}>
              <CardHeader className="flex flex-col gap-4 pb-6 max-lg:px-4">
                <div className={tablesPageStyles.setupTopRow}>
                  <div className={tablesPageStyles.setupTitle}>
                    <TableProperties size={34} strokeWidth={1.8} className={`text-primary flex-shrink-0 ${tablesPageStyles.setupIcon}`} aria-hidden="true" />
                    <CardTitle className={`mb-2 text-left text-2xl font-bold text-foreground ${tablesPageStyles.sectionHeading}`}>Table Setup</CardTitle>
                  </div>
                </div>
                <div className={tablesPageStyles.setupMainRow}>
                  <div className={tablesPageStyles.setupEventSelector}>
                    <label id="tables-setup-event-label" className={tablesPageStyles.setupEventLabel}>
                      <CalendarDays size={18} strokeWidth={1.8} aria-hidden="true" />Choose Event:
                    </label>
                    <Select value={globalSelectedEventId || "no-event"} onValueChange={handleGlobalEventSelect}>
                      <SelectTrigger aria-labelledby="tables-setup-event-label" className={`h-11 ${tablesPageStyles.eventField}`}>
                        <span className="!flex flex-1 min-w-0 items-center gap-2 text-left"><CalendarDays size={17} strokeWidth={1.8} className="shrink-0" aria-hidden="true" /><SelectValue placeholder="Choose Event" /></span>
                      </SelectTrigger>
                      <SelectContent className={`bg-popover border-border z-50 ${tablesPageStyles.eventMenu}`}>
                        {events.length > 0 ? events.map(event => <SelectItem key={event.id} value={event.id}>
                              <div className="flex items-center gap-[7px]">
                                <span>{event.name}</span>
                              </div>
                            </SelectItem>) : <SelectItem value="no-events" disabled>
                            {eventsLoading ? "Loading events..." : "No events found"}
                          </SelectItem>}
                      </SelectContent>
                    </Select>
                  </div>
                <div className={`text-left text-sm text-muted-foreground ${tablesPageStyles.setupCopy}`}>
                        <ul className="list-disc pl-5 space-y-1 max-lg:pl-4">
                          <li className="font-bold"><span data-export-controls-heading className={tablesPageStyles.importantHeading}><CircleAlert size={17} strokeWidth={1.8} className="shrink-0" aria-hidden="true" />Important – Please Read:</span></li>
                          <li>Design your perfect seating arrangements by adding the number of tables you want to host your guests.</li>
                          <li>Create the <strong>Head Table</strong> first, then create the remaining guest tables.</li>
                          <li>Use sequential table numbers such as <strong>"1, 2, 3, 4, 5"</strong>.</li>
                          <li>Alternatively, have some fun by creating table names like <strong>"Paris, New York, Rome, or Cairo"</strong>.</li>
                          <li>When complete, continue to <strong>Guest List &amp; RSVP</strong> to add and manage guests and allocate them to tables.</li>
                          <li>You can return here at any time to drag, drop and reallocate guests between tables.</li>
                        </ul>
                      </div>
                  <TablesExportControls event={selectedEvent} tables={tables} guests={guests} loading={tablesLoading || guestsLoading}/>
                </div>
                <div className={tablesPageStyles.setupBottomRow}>
                  {/* Create Tables Button */}
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <div className={tablesPageStyles.setupCreate}>
                          <Button 
                            variant="default" 
                            size="sm" 
                            className="rounded-full flex items-center gap-1.5 bg-green-500 hover:bg-green-600 text-white max-lg:h-11 max-lg:px-6" 
                            disabled={!selectedEventId} 
                            onClick={handleCreateTable}
                          >
                            <Plus size={16} strokeWidth={1.8} className="shrink-0" aria-hidden="true" />
                            Create Tables
                          </Button>
                        </div>
                      </TooltipTrigger>
                      {!selectedEventId && (
                        <TooltipContent>
                          <p>Choose Event first</p>
                        </TooltipContent>
                      )}
                    </Tooltip>
                  </TooltipProvider>
                </div>
              </CardHeader>
            </Card>

            {/* Tables Grid */}
            {selectedEventId && <Card className={`border border-primary shadow-[0_4px_20px_-4px_rgba(0,0,0,0.15)] ${tablesPageStyles.tablesPanel}`}>
                <CardContent className="px-6 pb-6 pt-0">
                  <h2 className={tablesPageStyles.tablesHeading}>
                    <TableProperties size={24} strokeWidth={1.8} aria-hidden="true" />
                    Your Event Tables
                  </h2>
                  {tablesLoading ? <div className="text-center py-8">
                      <div className="text-muted-foreground">Loading tables...</div>
                    </div> : tables.length > 0 ? (
                      <SortableTablesGrid
                        tables={tables}
                        guests={guests}
                        onMoveGuest={handleGuestMove}
                        onReorderGuests={handleReorderGuests}
                      >
                          <div className="grid grid-cols-1 items-start sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                            {tables.map(table => <TableCard key={table.id} table={table} onEdit={handleEditTable} onDelete={deleteTable} guests={guests} eventId={selectedEventId} participant1={selectedEvent?.partner1_name} participant2={selectedEvent?.partner2_name} />)}
                          </div>
                      </SortableTablesGrid>
                    ) : <div className={tablesPageStyles.emptyState}>
                      <p className={tablesPageStyles.emptyStateMessage}>No tables created yet</p>
                      <Button
                        variant="default"
                        size="sm"
                        className={`rounded-full inline-flex items-center justify-center gap-2 bg-green-500 text-white ${tablesPageStyles.emptyStateAction}`}
                        onClick={handleCreateTable}
                      >
                        <Plus className="w-5 h-5 text-white" aria-hidden="true" />
                        Create Your First Table
                      </Button>
                    </div>}
                </CardContent>
              </Card>}
          </div>;
      }
      case 'floor-plan':
        if (selectedEventType === 'cocktail') {
          return (
            <Card className="ww-box p-8 text-center">
              <CardTitle className="mb-2">Floor Plan Unavailable</CardTitle>
              <CardDescription>Floor plan and seating charts are disabled for Cocktail/Stand-up events.</CardDescription>
            </Card>
          );
        }
        return <><SeoHead title="Floor Plan | Wedding Waitress" description="Design and export your ceremony and reception floor plans." noIndex /><FloorPlanPage selectedEventId={selectedEventId} onEventSelect={setSelectedEventId} events={events} eventsLoading={eventsLoading} /></>;
      case 'signage':
        return <><SeoHead title="Seating Chart Signs | Wedding Waitress" description="Create and export your wedding seating chart signs." noIndex /><SignagePage selectedEventId={selectedEventId} onEventSelect={handleEventSelect} events={events} eventsLoading={eventsLoading} /></>;
      case 'qr-code':
        return (
          <>
            <SeoHead
              title="QR Code Seating Chart | Digital Wedding Seating Plan"
              description="Create a digital wedding seating chart with a QR code. Guests can scan to instantly find their table. No printing needed — simple, modern, and stress-free."
              noIndex
            />
            <QRCodeSeatingChart selectedEventId={globalSelectedEventId} onEventSelect={handleGlobalEventSelect} onNavigateToTab={handleTabChange} events={events} eventsLoading={eventsLoading} />
          </>
        );
      case 'live-slideshow':
        return <><SeoHead title="Live Slideshow | Wedding Waitress" description="Configure and preview your guest seating slideshow." noIndex /><LiveSlideshowSetup selectedEventId={globalSelectedEventId} onEventSelect={handleGlobalEventSelect} events={events} eventsLoading={eventsLoading} /></>;
      case 'dietary-chart':
        return <><SeoHead title="Dietary Requirements | Wedding Waitress" description="Review and export guest dietary requirements for your venue." noIndex /><KitchenDietaryChart eventId={globalSelectedEventId} onEventSelect={handleGlobalEventSelect} events={events} /></>;
      case 'full-seating-chart':
        return <><SeoHead title="Full Seating Chart | Wedding Waitress" description="Review and export your full guest seating chart." noIndex /><FullSeatingChartPage selectedEventId={globalSelectedEventId} onEventSelect={handleGlobalEventSelect} events={events} eventsLoading={eventsLoading} /></>;
      case 'place-cards':
        return <><SeoHead title="Name Place Cards | Wedding Waitress" description="Design and export personalized name place cards for your wedding guests." noIndex /><PlaceCardsPage selectedEventId={globalSelectedEventId} onEventSelect={handleGlobalEventSelect} events={events} eventsLoading={eventsLoading} /></>;
      case 'individual-table-chart':
        // Individual table seating chart feature
        return <><SeoHead title="Individual Table Charts | Wedding Waitress" description="Preview and export seating charts for each wedding table." noIndex /><IndividualTableSeatingChartPage selectedEventId={globalSelectedEventId} onEventSelect={handleGlobalEventSelect} events={events} eventsLoading={eventsLoading} /></>;
      case 'photo-callout-cards':
        return <><SeoHead title="Group Photo List | Wedding Waitress" description="Plan and share your wedding photo groups." noIndex /><PhotoCalloutPage key={globalSelectedEventId} selectedEventId={globalSelectedEventId} onEventSelect={handleGlobalEventSelect} events={events} /></>;
      case 'running-sheet':
        return <><SeoHead title="Run Sheet | Wedding Waitress" description="Plan and export your event schedule." noIndex /><RunningSheetPage selectedEventId={globalSelectedEventId} onEventSelect={handleGlobalEventSelect} events={events} /></>;
      case 'dj-mc-questionnaire':
        return <><SeoHead title="DJ & MC Questionnaire | Wedding Waitress" description="Plan your event music and entertainment." noIndex /><DJMCQuestionnairePage selectedEventId={globalSelectedEventId} onEventSelect={handleGlobalEventSelect} events={events} /></>;
      case 'invitations':
        return <><SeoHead title="Invitations & Cards | Wedding Waitress" description="Design and export your wedding invitations, save the dates and thank you cards." noIndex /><InvitationsPage selectedEventId={globalSelectedEventId} onEventSelect={handleGlobalEventSelect} events={events} eventsLoading={eventsLoading} /></>;
      case 'photo-video-gallery':
        return <PhotoVideoGalleryPage selectedEventId={globalSelectedEventId} onEventSelect={handleGlobalEventSelect} events={events} eventsLoading={eventsLoading} />;
      case 'live-streaming':
        return LiveStreamingPage ? <><SeoHead title="Live Streaming Preview | Wedding Waitress" description="Local streaming interface review." noIndex /><LiveStreamingPage initialEventName={events.find(event => event.id === globalSelectedEventId)?.name} /></> : null;
      case 'account':
        return <Account />;
      default:
        return <Card className="p-8 text-center">
            <TrendingUp className="w-16 h-16 mx-auto text-primary mb-4" />
            <CardTitle className="mb-2">Coming Soon</CardTitle>
            <CardDescription>
              This feature is under development. Stay tuned for updates!
            </CardDescription>
          </Card>;
    }
  };

  // Handle sign out
  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  // Route changes are optimistic; cached/realtime data remains mounted in this shell.
  const handleTabChange = (tabId: string) => {
    void (tabId === 'dashboard' ? loadBudgetDashboard() : preloadDashboardPage(tabId))?.catch(() => {});
    setActiveTab(tabId);
  };

  const handleTabIntent = (tabId: string) => {
    void (tabId === 'dashboard' ? loadBudgetDashboard() : preloadDashboardPage(tabId))?.catch(() => {});
  };

  // Only block on authentication check — data loads in background with cached UI
  if (authLoading) {
    return (
      <DashboardLoadingScreen
        appearance={getDashboardLoadingAppearance('/dashboard', `?tab=${encodeURIComponent(activeTab)}`)}
      />
    );
  }

  if (authError) {
    return (
      <div className="ww-application-background flex min-h-[100dvh] w-full items-center justify-center px-4">
        <Card className="ww-box w-full max-w-md p-8 text-center" role="alert">
          <CardTitle className="mb-2">Dashboard couldn’t load</CardTitle>
          <CardDescription className="mb-6">
            {authError}
          </CardDescription>
          <Button variant="default" size="xs" className="w-full rounded-full" onClick={retryAuth}>
            Try Again
          </Button>
        </Card>
      </div>
    );
  }

  // Show authentication error or redirect to landing
  if (!session) {
    return <div className="ww-application-background min-h-screen flex items-center justify-center">
        <Card className="ww-box p-8 text-center max-w-md">
          <CardTitle className="mb-4">Authentication Required</CardTitle>
          <CardDescription className="mb-6">
            You need to be signed in to access the dashboard. Please return to the home page to sign in or create an account.
          </CardDescription>
          <Button variant="default" size="xs" className="rounded-full w-full" onClick={() => navigate('/')}>
            Go to Home Page
          </Button>
        </Card>
      </div>;
  }
  // During a cold lazy-page load, keep all content-area chrome paired with the
  // page that is still on screen. Only the sidebar selection follows activeTab.
  const contentTab = renderedTab;

  return <SidebarProvider>
    {/* Defensive page-level noIndex — protects every dashboard tab even if a tab forgets its own SeoHead. */}
    <SeoHead
      title="Event Budget Planner | Wedding Waitress"
      description="View your event at a glance and plan, track and manage your event budget."
      noIndex
    />
    <div data-dashboard-shell className={`dashboard-shell ww-application-background relative min-h-screen dashboard-surface w-full mobile-contain ${contentTab === 'my-events' ? 'ww-myevents-brown' : ''}${contentTab === 'running-sheet' ? ' ww-running-sheet-shell' : ''}${contentTab === 'dj-mc-questionnaire' ? ' ww-djmc-shell' : ''}`}>
      {/* Expiry Warning Banner */}
      <div className="print:hidden">
        <ExpiryWarningBanner />
      </div>

      {/* The sidebar is an off-screen sheet below the desktop breakpoint. */}
      <SidebarTrigger
        className="fixed bottom-4 left-4 z-40 h-11 w-11 rounded-full border border-[#967A59]/45 bg-card shadow-lg lg:hidden print:hidden"
        aria-label="Expand sidebar"
        title="Expand sidebar"
      />
      
      {/* Sidebar and Main Content */}
      <div className="flex w-full">
        {/* Sidebar */}
        <div className="print:hidden" data-dashboard-sidebar>
          <AppSidebar activeTab={activeTab} onTabChange={handleTabChange} onTabIntent={handleTabIntent} onSignOut={handleSignOut} />
        </div>
        
        {/* Main Content - Mobile optimized padding */}
        <main data-dashboard-content style={contentTab === 'running-sheet' || contentTab === 'photo-callout-cards' ? { '--ww-application-background-color': '#f3eadc', '--ww-application-background-image': 'none' } as React.CSSProperties : undefined} data-solid-text-surface={contentTab === 'photo-video-gallery' ? 'dark' : 'light'} className={`ww-application-background flex-1 w-full px-3 sm:px-4 md:px-6 lg:px-8 py-4 sm:py-6 min-w-0 overflow-x-hidden${BROWN_OUTLINE_TABS.has(contentTab) ? ` ${pageSpacingStyles.corePageBottomSpacing}` : ''}${contentTab === 'dashboard' ? ` ${dashboardOverviewStyles.mainSurface}` : ''}${ESPRESSO_FULL_PAGE_TABS.has(contentTab) ? ` ${signagePageStyles.fullPageSurface}` : ''}${contentTab === 'signage' ? ` ${signagePageStyles.signageWorkspaceSurface}` : ''}${contentTab === 'invitations' ? ` ${invitationsPageStyles.invitationsWorkspaceSurface}` : ''}${contentTab === 'place-cards' ? ` ${placeCardsPageStyles.placeCardsWorkspaceSurface}` : ''}${contentTab === 'individual-table-chart' ? ` ${individualTableChartStyles.workspaceSurface}` : ''}${contentTab === 'dietary-chart' ? ` ${kitchenDietaryStyles.dietaryWorkspaceSurface}` : ''}${contentTab === 'full-seating-chart' ? ` ${fullSeatingChartStyles.fullSeatingWorkspaceSurface}` : ''}${contentTab === 'photo-video-gallery' ? ` ${photoVideoManagementStyles.photoVideoWorkspaceMain}` : ''}${contentTab === 'my-events' ? ` ${myEventsStyles.mainSurface}` : ''}${contentTab === 'table-list' ? ` ${tablesPageStyles.mainSurface}` : ''}${contentTab === 'guest-list' ? ` ${guestListStyles.mainSurface}` : ''}${contentTab === 'qr-code' ? ` ${qrCodePageStyles.mainSurface}` : ''}${BROWN_OUTLINE_TABS.has(contentTab) ? ' ww-brown-outline-core' : ''}${BROWN_OUTLINE_TABS.has(contentTab) && contentTab !== 'running-sheet' ? ' ww-heading-system' : ''}${BROWN_OUTLINE_TABS.has(contentTab) || contentTab === 'photo-video-gallery' ? ' ww-solid-text' : ''}${contentTab === 'floor-plan' ? ' ww-floorplan-brown' : ''}${contentTab === 'live-slideshow' ? ' ww-live-slideshow-brown' : ''}${contentTab === 'running-sheet' ? ' ww-running-sheet-main' : ''}${contentTab === 'dj-mc-questionnaire' ? ' ww-djmc-main' : ''}`}>
          <div className="w-full max-w-none">
            {/* Stats Bar excluded from: My Events, QR Code, Dashboard, Vendor Team, Planner, Wishing Well, RSVP, Floor Plan, Live Slideshow, Printables, Place Cards, Dietary Requirements, Full Seating Chart, DJ & MC Questionnaire, Running Sheet, AI Features */}
            {contentTab !== 'my-events' && contentTab !== 'qr-code' && contentTab !== 'dashboard' && contentTab !== 'vendor-team' && contentTab !== 'planner' && contentTab !== 'wishing-well' && contentTab !== 'rsvp-invite' && contentTab !== 'floor-plan' && contentTab !== 'live-slideshow' && contentTab !== 'printables' && contentTab !== 'individual-table-chart' && contentTab !== 'place-cards' && contentTab !== 'dietary-chart' && contentTab !== 'full-seating-chart' && contentTab !== 'dj-mc-questionnaire' && contentTab !== 'running-sheet' && contentTab !== 'photo-callout-cards' && contentTab !== 'invitations' && contentTab !== 'signage' && contentTab !== 'account' && contentTab !== 'photo-video-gallery' && contentTab !== 'live-streaming' && <div className={`print:hidden${contentTab === 'table-list' || contentTab === 'guest-list' ? ' ww-tables-stats' : ''}${contentTab === 'table-list' ? ` ${tablesPageStyles.stats}` : ''}${contentTab === 'guest-list' ? ` ${guestListStyles.stats}` : ''}`}>
              {(contentTab === 'table-list' || contentTab === 'guest-list') ? (
                  <StatsBar stats={statsData} />
              ) : (
                <StatsBar stats={statsData} />
              )}
            </div>}
            
            {/* Tab Content */}
            <Suspense
              fallback={<DashboardPageSkeleton />}
            >
              <div className="space-y-4 sm:space-y-6 mt-4 sm:mt-6">
                {renderTabContent(renderedTab)}
              </div>
            </Suspense>
          </div>
        </main>
      </div>
      
      {/* Create/Edit Table Modal */}
      {showCreateTableModal && (
        <Suspense fallback={null}>
          <CreateTableModal
            isOpen
            onClose={handleCloseModal}
            onSave={handleSaveTable}
            editingTable={editingTable}
            existingTables={tables}
            eventGuestLimit={tableGuestLimit ?? undefined}
            currentEventName={events.find(e => e.id === selectedEventId)?.name}
            celebrationType={getEventCelebrationType(selectedEvent)}
            primaryParticipant1={selectedEvent?.partner1_name}
            primaryParticipant2={selectedEvent?.partner2_name}
            planName={plan?.plan_name}
            planGuestLimit={plan?.guest_limit}
            isTrial={isTrialGuestPlan(plan?.plan_name)}
            onUpgradePlan={() => {
              setShowCreateTableModal(false);
              setShowUpgradePlanModal(true);
            }}
            onBuyGuestCapacity={!hasPlatformOwnerAccess && /^(essential|premium|ultimate|unlimited)$/i.test(plan?.plan_name || '') ? () => {
              setShowCreateTableModal(false);
              navigate('/dashboard?tab=guest-list&guest-upgrade=1');
            } : undefined}
          />
        </Suspense>
      )}

      <Suspense fallback={null}>
        <UpgradePlanModal open={showUpgradePlanModal} onOpenChange={setShowUpgradePlanModal} />
      </Suspense>

      {/* Plan Expired Modal */}
      <PlanExpiredModal
        isOpen={showPlanExpired}
        onClose={() => setShowPlanExpired(false)}
        onUpgrade={() => {
          setShowPlanExpired(false);
          toast({
            title: "Upgrade Coming Soon",
            description: "Plan upgrades will be available once Stripe is connected.",
          });
        }}
        trialExtended={plan?.trial_extended ?? false}
      />
    </div>
  </SidebarProvider>;
};

export const Dashboard = withTrialUpgradeChoice(DashboardContent,UpgradePlanModal);

