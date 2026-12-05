import {useBudgetPageCopy} from '@/i18n/useBudgetPageCopy';
import '@/styles/BudgetPagePolish.css';
import {RunSheetPublicDemo} from './RunSheetPublicDemo';
import { useLiveViewCardCopy } from '@/i18n/useLiveViewCardCopy';
import { GuestPublicShowcase, GuestDietaryStaffCard } from './GuestPublicShowcase';
import { BudgetPublicShowcase } from './BudgetPublicShowcase';
import { TablesPublicShowcase } from './TablesPublicShowcase';
import { InvitationSuitePublicPreview } from './InvitationSuitePublicPreview';
import { DietaryPublicPreview } from './DietaryPublicPreview';
import { FullSeatingPublicPreview } from './FullSeatingPublicPreview';
import { IndividualTablePublicPreview } from './IndividualTablePublicPreview';
import { PhotoVideoExperiences } from './PhotoVideoExperiences';
import { ArrowRight, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { productById, publicProducts } from '@/content/publicProducts';
import { eventTypeById, relevantEventIdsByProduct } from '@/content/publicEventTypes';
import { PublicCopy } from '@/i18n/PublicCopy';
import { usePublicCopy } from '@/i18n/usePublicCopy';
import { AuthGatedCtaLink } from '@/components/auth/AuthGatedCtaLink';
import { CookieBanner } from '@/components/ui/CookieBanner';
import { SeoHead } from '@/components/SEO/SeoHead';
import { publicHeroForRoute } from '@/config/publicHeroManifest';
import { Header } from './Header';
import { PublicFooter } from './PublicFooter';
import { PublicPageHero } from './PublicPageHero';
import { MyEventsFinalCta as PlanningFinalCta } from './MyEventsFinalCta';
import '@/styles/PublicSite.css';
import '@/styles/MyEventsWorkflowCards.css';
import '@/styles/RefreshedPlanningProducts.css';

export type RefreshedPlanningProductId = 'event-budget-planner' | 'tables' | 'guest-list' | 'floor-plan' | 'live-slideshow' | 'invitations-cards' | 'photo-video-sharing' | 'seating-chart-signs' | 'name-place-cards' | 'individual-table-charts' | 'full-seating-chart' | 'dietary-requirements' | 'dj-mc-questionnaire' | 'running-sheet';
interface PhotoCard {
  id: string;
  title: string;
  text: string;
  photo: string;
  href?: string;
  action?: string;
  alt?: string;
  artwork?: string;
}
const benefitPhotos: Record<RefreshedPlanningProductId, readonly string[]> = {
  'event-budget-planner': ['budget','expenses','reports'],
  tables: ['table-planning','seat-assignment','seating-output'],
  'guest-list': ['guest-households','rsvp-tracking','guest-messaging'],
  'floor-plan': ['reception-layout','ceremony-layout','venue-plans'],
  'live-slideshow': ['live-slideshow','slideshow-devices','corporate-events'],
  'invitations-cards': ['invitations-cards','card-personalisation','my-events'],
  'photo-video-sharing': ['guest-uploads','shared-gallery','shared-moments'],
  'seating-chart-signs': ['seating-output','full-seating-chart','qr-code-seating-chart'],
  'name-place-cards': ['name-place-cards','place-card-design','place-card-print'],
  'individual-table-charts': ['individual-table-charts','table-planning','guest-households'],
  'full-seating-chart': ['rsvp-tracking','seat-assignment','reports'],
  'dietary-requirements': ['guest-households','seat-assignment','individual-table-charts'],
  'dj-mc-questionnaire': ['dj-reception-real','wedding-music-real','run-planning-real'],
  'running-sheet': ['run-planning-real','dj-reception-real','wedding-music-real'],
};
const eventPhotoAlt: Record<string,string> = {
  weddings: 'Bride and groom celebrating their wedding',
  'corporate-events': 'Corporate event with champagne service',
  'birthdays-parties': 'Children celebrating a birthday with cake and balloons',
};

function PhotoCards({ cards, variant, tail }: { cards: PhotoCard[]; variant: 'benefits' | 'related' | 'workflow'; tail?: React.ReactNode }) {
  const copy = usePublicCopy();
  return <><div className={'ww-refreshed-card-grid ww-refreshed-' + variant} data-planning-card-grid={variant}>{cards.map(card => {
    const base = card.artwork ? '/images/photo-video-supplied/' + card.artwork : '/images/planning-products/' + card.photo;
    const content = <><div className={'ww-refreshed-card-media'+(card.artwork ? ' ww-gallery-phone-media' : '')}><img src={base+'-960.webp'} srcSet={base+'-480.webp 480w, '+base+'-960.webp 960w'} sizes="(min-width: 1212px) 377px, (min-width: 1024px) calc((100vw - 80px) / 3), (min-width: 640px) calc((100vw - 56px) / 2), calc(100vw - 32px)" width="960" height={card.artwork ? 1440 : 640} alt={card.alt ? copy(card.alt) : ''} loading="lazy" decoding="async" /></div><div className="ww-refreshed-card-body"><h3><PublicCopy text={card.title} /></h3><p><PublicCopy text={card.text} /></p>{card.action && <span className="ww-public-link ww-refreshed-card-action"><PublicCopy text={card.action} /><ArrowRight size={16} aria-hidden="true" /></span>}</div></>;
    return card.href ? <Link key={card.id} to={card.href} className="ww-card ww-focus ww-refreshed-photo-card" data-planning-card={card.id}>{content}</Link> : <article key={card.id} className="ww-card ww-refreshed-photo-card" data-planning-card={card.id}>{content}</article>;
  })}</div>{tail}</>;
}

// Only the approved public planning routes use this presentation. Product data and app tools are unchanged.
export function RefreshedPlanningProductPage({ productId }: { productId: RefreshedPlanningProductId }) {
  const copy = usePublicCopy();
  const liveViewCopy = useLiveViewCardCopy();
  const budgetPageCopy = useBudgetPageCopy();
  const realDemo = productId === 'dj-mc-questionnaire' ? '/images/planning-products/dj-reception-real-1600.webp' : productId === 'running-sheet' ? '/images/planning-products/run-planning-real-1600.webp' : undefined;
  const product = productById(productId);
  if (!product) return null;
  const related = product.related.map(id => publicProducts.find(item => item.id === id)).filter((item): item is NonNullable<typeof item> => Boolean(item));
  const events = (relevantEventIdsByProduct[product.id] ?? []).map(id => eventTypeById(id)).filter((item): item is NonNullable<typeof item> => Boolean(item));
  const jsonLd = [
    { '@context': 'https://schema.org', '@type': 'WebPage', name: copy(product.seoTitle), description: copy(product.metaDescription), url: 'https://weddingwaitress.com.au'+product.path, isPartOf: { '@type': 'WebSite', name: 'Wedding Waitress', url: 'https://weddingwaitress.com.au' } },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: copy('Home'), item: 'https://weddingwaitress.com.au/' },
      { '@type': 'ListItem', position: 2, name: copy('Products'), item: 'https://weddingwaitress.com.au/products' },
      { '@type': 'ListItem', position: 3, name: copy(product.name), item: 'https://weddingwaitress.com.au'+product.path },
    ] },
  ];
  return <div className="ww-public min-h-screen ww-refreshed-planning-page" data-planning-product={product.id}>
    <SeoHead title={copy(product.seoTitle)} description={copy(product.metaDescription)} canonicalPath={product.path} jsonLd={jsonLd} />
    <Header />
    <main>
      <PublicPageHero asset={publicHeroForRoute(product.path)} eyebrow={product.group} title={productId === 'event-budget-planner' ? budgetPageCopy[0] : product.h1} description={product.lead}
        breadcrumbs={<nav aria-label="Breadcrumb" className="ww-public-hero-breadcrumb mb-8 flex items-center gap-2 text-sm"><Link className="ww-focus" to="/products"><PublicCopy text="Products" /></Link><ChevronRight size={15} aria-hidden="true" /><span><PublicCopy text={product.name} /></span></nav>}
        actions={<><AuthGatedCtaLink to="/dashboard" alwaysSignUp className="ww-button-primary ww-focus"><PublicCopy text="Start Planning Free " /><ArrowRight size={18} aria-hidden="true" /></AuthGatedCtaLink><a href="#product-demo" className="ww-button-hero-secondary ww-focus"><PublicCopy text="See it in action" /></a></>}
        note="7-day free trial · Up to 20 guests · No credit card required" />
      {productId === 'running-sheet' ? <RunSheetPublicDemo /> : <section id="product-demo" className="ww-section ww-section-cream scroll-mt-24 ww-refreshed-demo"><div className="ww-container grid gap-10 lg:grid-cols-[1.05fr_.95fr] lg:items-center"><div className="ww-refreshed-demo-photo" data-ww-parallax><img src={productId === 'photo-video-sharing' ? '/images/public-products/photo-video-sharing-demo-v2.webp' : realDemo || product.image} alt={realDemo ? '' : copy('{{image}} product demonstration').replace('{{image}}',copy(product.imageAlt))} loading="lazy" className="aspect-[16/10] w-full object-cover" /></div><div><p className="ww-eyebrow mb-3"><PublicCopy text="What you can do" /></p><h2 className="ww-title"><PublicCopy text="Make this part of planning feel simpler" /></h2><p className="ww-lead mt-5"><PublicCopy text={productId === 'photo-video-sharing' ? "The connected experiences can be enabled for your event and shared with guests through simple browser-based links and QR access." : product.demonstration} /></p></div></div></section>}

      {productId === 'individual-table-charts' && <IndividualTablePublicPreview />}
      {productId === 'full-seating-chart' && <FullSeatingPublicPreview />}
      {productId === 'dietary-requirements' && <DietaryPublicPreview />}
      {productId === 'invitations-cards' && <InvitationSuitePublicPreview />}
      {productId === 'tables' && <TablesPublicShowcase />}
      {productId === 'event-budget-planner' && <BudgetPublicShowcase />}
      {productId === 'guest-list' && <GuestPublicShowcase />}
      <section className="ww-section ww-refreshed-section" data-planning-section="benefits"><div className="ww-container"><div className="max-w-2xl"><p className="ww-eyebrow mb-3"><PublicCopy text="Why it helps" /></p><h2 className="ww-title"><PublicCopy text="Practical tools for a real wedding workflow" /></h2></div><PhotoCards variant="benefits" tail={productId === 'guest-list' ? <GuestDietaryStaffCard /> : undefined} cards={[...product.benefits.map((benefit,index)=>({id:'benefit-'+index,title:benefit.title,text:benefit.text,photo:benefitPhotos[productId][index],artwork:productId === 'photo-video-sharing' && index === 1 ? 'photo_video_guest_gallery_iphone' : undefined})),...(productId === 'live-slideshow' ? [{id:'guest-moments-live-view',title:liveViewCopy(0),text:liveViewCopy(1),photo:'guest-moments-live-view'}] : [])]} /></div></section>
      {productId === 'photo-video-sharing' && <PhotoVideoExperiences />}
      <section className="ww-section ww-section-espresso"><div className="ww-container grid gap-8 lg:grid-cols-[.75fr_1.25fr] lg:items-center"><div><p className="ww-eyebrow mb-3"><PublicCopy text="How it connects" /></p><h2 className="ww-title"><PublicCopy text="One product, part of one platform" /></h2></div><p className="text-lg leading-8 text-white/75"><PublicCopy text={product.connects} /></p></div></section>
      <section className="ww-section ww-refreshed-section" data-planning-section="related"><div className="ww-container"><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="ww-eyebrow mb-3"><PublicCopy text="Related products" /></p><h2 className="ww-title"><PublicCopy text="Continue your planning flow" /></h2></div><Link to="/products" className="ww-public-link ww-focus font-semibold"><PublicCopy text="Explore all products →" /></Link></div><PhotoCards variant="related" cards={related.map(item=>({id:item.id,title:item.name,text:item.lead,photo:item.id,href:item.path}))} /></div></section>
      {events.length>0 && <section className="ww-section ww-refreshed-section ww-refreshed-workflow-section" data-planning-section="workflow"><div className="ww-container"><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="ww-eyebrow mb-3"><PublicCopy text="Useful for" /></p><h2 className="ww-title"><PublicCopy text="See this product in an event workflow" /></h2></div><Link to="/events" className="ww-public-link ww-focus font-semibold"><PublicCopy text="Explore all event types →" /></Link></div><PhotoCards variant="workflow" cards={events.map(event=>({id:event.id,title:event.name,text:event.lead,photo:event.id,alt:eventPhotoAlt[event.id],href:event.path,action:'View event guide '}))} /></div></section>}
      <PlanningFinalCta heading={productId === 'event-budget-planner' ? budgetPageCopy[1] : undefined} productName={product.id === 'dj-mc-questionnaire' ? 'DJ & MC Questionnaire' : product.shortName.toLowerCase()} />
    </main>
    <PublicFooter /><CookieBanner />
  </div>;
}
