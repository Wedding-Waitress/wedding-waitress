import type { PublicEventTypeId } from '@/content/publicEventTypes';

export const occasionPhoto: Record<PublicEventTypeId, string> = {
  weddings: 'reception', engagements: 'seaside-proposal', 'birthdays-parties': 'party',
  'corporate-events': 'registration', 'christmas-seasonal-events': 'christmas-selfie',
  'memorials-celebrations-of-life': 'remembrance',
};
export const challengePhotos: Record<PublicEventTypeId, readonly string[]> = {
  weddings: ['seating', 'planning', 'reception'],
  engagements: ['seaside-proposal', 'romance', 'couple-dance'],
  'birthdays-parties': ['party', 'planning', 'album'],
  'corporate-events': ['registration', 'conference', 'program'],
  'christmas-seasonal-events': ['festive-preparation', 'christmas-dinner', 'new-year'],
  'memorials-celebrations-of-life': ['support', 'church', 'album'],
};
export const stepPhotos: Record<PublicEventTypeId, readonly string[]> = {
  weddings: ['planning', 'seating', 'invitations', 'reception'],
  engagements: ['romance', 'invitations', 'table', 'couple-dance'],
  'birthdays-parties': ['birthday', 'program', 'table', 'album'],
  'corporate-events': ['display', 'program', 'table', 'registration'],
  'christmas-seasonal-events': ['festive-preparation', 'seasonal-cards', 'festive-table', 'new-year'],
  'memorials-celebrations-of-life': ['church', 'planning', 'seating', 'album'],
};
const productPhotos: Record<string,string> = {
  'my-events': 'planning', 'guest-list': 'program', 'invitations-cards': 'invitations', tables: 'table',
  'dietary-requirements': 'labelled-food', 'running-sheet': 'planning', 'photo-video-sharing': 'phone',
  'full-seating-chart': 'seating', 'live-slideshow': 'display',
};
export function productPhoto(eventId: PublicEventTypeId, productId: string) {
  if (eventId === 'christmas-seasonal-events') {
    const seasonal: Record<string,string> = {'invitations-cards':'seasonal-cards',tables:'festive-table','photo-video-sharing':'christmas-selfie','guest-list':'festive-preparation'};
    if(seasonal[productId]) return seasonal[productId];
  }
  if(productId === 'photo-video-sharing' && eventId === 'engagements') return 'couple-dance';
  if(productId === 'photo-video-sharing' && ['birthdays-parties','memorials-celebrations-of-life'].includes(eventId)) return 'album';
  return productPhotos[productId] || 'planning';
}
export const examplePhotos: Record<PublicEventTypeId,string> = {
  weddings:'reception', engagements:'romance', 'birthdays-parties':'birthday',
  'corporate-events':'table', 'christmas-seasonal-events':'festive-preparation', 'memorials-celebrations-of-life':'catering',
};
