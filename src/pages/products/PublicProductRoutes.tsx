import { FloorPlanProductPage } from '@/components/Layout/FloorPlanProductPage';
import { PhotoCalloutProductPage } from '@/components/Layout/PhotoCalloutProductPage';
import { RefreshedPlanningProductPage } from '@/components/Layout/RefreshedPlanningProductPage';
import { ProductPageLayout } from '@/components/Layout/ProductPageLayout';
import { QrCodeSeatingChartPage } from './QrCodeSeatingChartPage';

export const ProductMyEvents = () => <ProductPageLayout productId="my-events" />;
export const ProductEventBudgetPlanner = () => <RefreshedPlanningProductPage productId="event-budget-planner" />;
export const ProductGuestList = () => <RefreshedPlanningProductPage productId="guest-list" />;
export const ProductTables = () => <RefreshedPlanningProductPage productId="tables" />;
export const ProductQrCodeSeatingChart = QrCodeSeatingChartPage;
export const ProductSeatingChartSigns = () => <RefreshedPlanningProductPage productId="seating-chart-signs" />;
export const ProductInvitationsCards = () => <RefreshedPlanningProductPage productId="invitations-cards" />;
export const ProductNamePlaceCards = () => <RefreshedPlanningProductPage productId="name-place-cards" />;
export const ProductIndividualTableCharts = () => <RefreshedPlanningProductPage productId="individual-table-charts" />;
export const ProductFloorPlan = FloorPlanProductPage;
export const ProductDietaryRequirements = () => <RefreshedPlanningProductPage productId="dietary-requirements" />;
export const ProductFullSeatingChart = () => <RefreshedPlanningProductPage productId="full-seating-chart" />;
export const ProductLiveSlideshow = () => <RefreshedPlanningProductPage productId="live-slideshow" />;
export const ProductDjMcQuestionnaire = () => <RefreshedPlanningProductPage productId="dj-mc-questionnaire" />;
export const ProductRunningSheet = () => <RefreshedPlanningProductPage productId="running-sheet" />;
export const ProductPhotoVideoSharing = () => <RefreshedPlanningProductPage productId="photo-video-sharing" />;

export const ProductPhotoGroupList = PhotoCalloutProductPage;
