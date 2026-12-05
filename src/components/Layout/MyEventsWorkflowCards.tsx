import type { PublicEventType } from '@/content/publicEventTypes';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PublicCopy } from '@/i18n/PublicCopy';
import { usePublicCopy } from '@/i18n/usePublicCopy';
import weddings from '@/assets/homepage-weddings-card.jpg';
import engagements from '@/assets/homepage-engagements-card.jpg';
import memorials from '@/assets/homepage-celebrations-of-life-card.jpg';
import '@/styles/MyEventsWorkflowCards.css';
const photos: Record<string,{src:string;alt:string}> = {
  weddings: {src:weddings,alt:'Bride and groom celebrating their wedding'},
  engagements: {src:engagements,alt:'Engaged couple celebrating their proposal'},
  'memorials-celebrations-of-life': {src:memorials,alt:'Friends raising champagne together at a celebration'},
};
export function MyEventsWorkflowCards({ events }: { events: PublicEventType[] }) {
  const copy = usePublicCopy();
  return <div className="mt-9 ww-my-events-workflow-cards">{events.map(event => <Link key={event.id} to={event.path} className="ww-card ww-focus ww-my-events-workflow-card">
    <div className="ww-my-events-workflow-media"><img src={photos[event.id].src} alt={copy(photos[event.id].alt)} loading="lazy" decoding="async" /></div>
    <div className="ww-my-events-workflow-body"><h3><PublicCopy text={event.name} /></h3><p><PublicCopy text={event.lead} /></p><span className="ww-public-link ww-my-events-workflow-link"><PublicCopy text="View event guide " /><ArrowRight size={16} aria-hidden="true" /></span></div>
  </Link>)}</div>;
}
