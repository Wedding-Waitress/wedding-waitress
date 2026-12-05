import type { PublicProduct } from '@/content/publicProducts';
import { Link } from 'react-router-dom';
import { PublicCopy } from '@/i18n/PublicCopy';
import '@/styles/MyEventsRelatedCards.css';
const artwork: Record<string,string> = { 'guest-list':'guest-list', 'invitations-cards':'invitations', 'running-sheet':'run-sheet' };
export function MyEventsRelatedCards({ products }: { products: PublicProduct[] }) {
  return <div className="mt-9 grid gap-5 md:grid-cols-3 ww-my-events-related-cards">{products.map(item => <Link key={item.id} to={item.path} className="ww-card ww-focus group ww-my-events-related-card"><img src={'/images/my-events-related/'+artwork[item.id]+'-960.webp'} srcSet={'/images/my-events-related/'+artwork[item.id]+'-480.webp 480w, /images/my-events-related/'+artwork[item.id]+'-960.webp 960w'} sizes="(min-width:1212px) 380px, (min-width:768px) calc((100vw - 72px) / 3), calc(100vw - 32px)" decoding="async" className="ww-my-events-related-art" width="960" height="520" alt="" aria-hidden="true" loading="lazy" /><div className="ww-my-events-related-copy"><h3 className="text-lg font-semibold"><PublicCopy text={item.name} /></h3><p className="mt-2 text-sm leading-6 text-[#6f625b]"><PublicCopy text={item.lead} /></p></div></Link>)}</div>;
}
