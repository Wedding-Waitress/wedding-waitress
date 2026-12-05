import { productById } from './publicProducts';
import { publicHeroForRoute } from '@/config/publicHeroManifest';

export interface HomepageProductCard {
  id: string; title: string; description: string; href: string;
  image: string; imageAvif: string;
}
const card = (productId: string, options: Partial<HomepageProductCard> = {}): HomepageProductCard => {
  const product = productById(productId);
  if (!product) throw new Error('Unknown homepage product: ' + productId);
  const hero = publicHeroForRoute(product.path);
  return { id: product.id, title: product.name, description: product.benefits[0].text,
    href: product.path, image: hero.webp, imageAvif: hero.avif, ...options };
};
// The DOM order is the reading order on every screen size.
export const homepageProducts: HomepageProductCard[] = [
  card('my-events'),
  card('event-budget-planner', { title: 'Budget Planner' }),
  card('tables'),
  card('guest-list'),
  card('floor-plan', { id: 'ceremony-floor-plan', title: 'Ceremony Floor Plan', href: '/floor-plan#product-demo', description: 'Arrange sides, wedding party, family sections, rows, chairs and the central aisle.' }),
  card('floor-plan', { id: 'reception-floor-plan', title: 'Reception Floor Plan', href: '/floor-plan#product-demo', description: 'Plan reception tables and seating with your event’s real guest information.' }),
  card('qr-code-seating-chart'),
  card('live-slideshow'),
  card('invitations-cards', { id: 'invitations', title: 'Invitations', description: 'Control text zones, backgrounds, QR placement and personal messages.' }),
  card('invitations-cards', { id: 'save-date-thank-you', title: 'Save the Date – Thank You Cards', href: '/invitations-cards#product-demo', description: 'Create save the date and thank you cards for your celebration.' }),
  card('name-place-cards'),
  card('photo-video-sharing', { description: 'Collect guest photos and videos in one shared event gallery.' }),
  card('photo-video-sharing', { id: 'digital-guestbook', title: 'Digital Guestbook', href: '/photo-video-sharing#guestbook', description: 'Collect written messages and well wishes from your guests.' }),
  card('photo-video-sharing', { id: 'recorded-guestbook', title: 'Digital Audio & Video Guestbook', href: '/photo-video-sharing#guestbook', description: 'Capture personal audio and video messages from your guests.' }),
  card('photo-video-sharing', { id: 'digital-photo-booth', title: 'Digital Photo Booth', href: '/photo-video-sharing#photo-booth', description: 'Let guests take and share fun photo booth pictures.' }),
  card('seating-chart-signs', { title: 'Seating Chart Sign' }),
  card('individual-table-charts'),
  card('full-seating-chart'),
  card('dietary-requirements'),
  card('dj-mc-questionnaire'),
  card('running-sheet'),
  card('photo-callout-cards'),
];
