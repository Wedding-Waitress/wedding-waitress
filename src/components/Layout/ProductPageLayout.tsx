import { MyEventsWorkflowCards } from './MyEventsWorkflowCards';
import { MyEventsFinalCta } from './MyEventsFinalCta';
import { MyEventsRelatedCards } from './MyEventsRelatedCards';
import { MyEventsBenefits } from './MyEventsBenefits';
import { MyEventsProductDemo } from './MyEventsProductDemo';
import { PublicCopy } from '@/i18n/PublicCopy';
import { PublicProductCta } from '@/i18n/PublicProductCta';
import { usePublicCopy } from '@/i18n/usePublicCopy';
import React from 'react';
import { ArrowRight, Check, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AuthGatedCtaLink } from '@/components/auth/AuthGatedCtaLink';
import { CookieBanner } from '@/components/ui/CookieBanner';
import { photoVideoSectionIds, publicProducts, productById } from '@/content/publicProducts';
import { eventTypeById, relevantEventIdsByProduct } from '@/content/publicEventTypes';
import { Header } from './Header';
import { PublicFooter } from './PublicFooter';
import { SeoHead } from '@/components/SEO/SeoHead';
import { PublicPageHero } from './PublicPageHero';
import { publicHeroForRoute } from '@/config/publicHeroManifest';
import '@/styles/PublicSite.css';

export interface ProductPageLayoutProps { productId: string }
const SITE_URL = 'https://weddingwaitress.com.au';

export const ProductPageLayout: React.FC<ProductPageLayoutProps> = ({ productId }) => {
  const copy = usePublicCopy();
  const product = productById(productId);
  if (!product) return null;
  const related = product.related.map((id) => publicProducts.find((item) => item.id === id)).filter((item): item is NonNullable<typeof item> => Boolean(item));
  const relevantEvents = (relevantEventIdsByProduct[product.id] ?? []).map((id) => eventTypeById(id)).filter((item): item is NonNullable<typeof item> => Boolean(item));
  const ctaProductName = product.id === 'dj-mc-questionnaire' ? 'DJ & MC Questionnaire' : product.shortName.toLowerCase();
  const jsonLd = [
    { '@context': 'https://schema.org', '@type': 'WebPage', name: copy(product.seoTitle), description: copy(product.metaDescription), url: `${SITE_URL}${product.path}`, isPartOf: { '@type': 'WebSite', name: 'Wedding Waitress', url: SITE_URL } },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: copy('Home'), item: `${SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: copy('Products'), item: `${SITE_URL}/products` },
      { '@type': 'ListItem', position: 3, name: copy(product.name), item: `${SITE_URL}${product.path}` },
    ] },
  ];

  return <div className="ww-public min-h-screen">
    <SeoHead title={copy(product.seoTitle)} description={copy(product.metaDescription)} canonicalPath={product.path} jsonLd={jsonLd} />
    <Header />
    <main>
      <PublicPageHero
        asset={publicHeroForRoute(product.path)}
        eyebrow={product.group}
        title={product.h1}
        description={product.lead}
        breadcrumbs={<nav aria-label="Breadcrumb" className="ww-public-hero-breadcrumb mb-8 flex items-center gap-2 text-sm"><Link className="ww-focus" to="/products"><PublicCopy text={"Products"} /></Link><ChevronRight size={15} aria-hidden="true" /><span><PublicCopy text={product.name} /></span></nav>}
        actions={<><AuthGatedCtaLink to="/dashboard" alwaysSignUp className="ww-button-primary ww-focus"><PublicCopy text={"Start Planning Free "} /><ArrowRight size={18} aria-hidden="true" /></AuthGatedCtaLink><a href="#product-demo" className="ww-button-hero-secondary ww-focus"><PublicCopy text={"See it in action"} /></a></>}
        note="7-day free trial · Up to 20 guests · No credit card required"
      />
      {product.id === 'my-events' ? <MyEventsProductDemo description={product.demonstration} /> : (
      <section id="product-demo" className="ww-section ww-section-cream scroll-mt-24"><div className="ww-container grid gap-10 lg:grid-cols-[1.05fr_.95fr] lg:items-center"><div className="ww-media-card" data-ww-parallax><img src={product.id === 'photo-video-sharing' ? '/images/public-products/photo-video-sharing-demo-v2.webp' : product.image} alt={copy('{{image}} product demonstration').replace('{{image}}', copy(product.imageAlt))} loading="lazy" className="aspect-[16/10] w-full object-cover" /></div><div><p className="ww-eyebrow mb-3"><PublicCopy text={"What you can do"} /></p><h2 className="ww-title"><PublicCopy text={"Make this part of planning feel simpler"} /></h2><p className="ww-lead mt-5"><PublicCopy text={product.demonstration} /></p></div></div></section>
      )}
      {product.id === 'my-events' ? <MyEventsBenefits benefits={product.benefits} /> : (
      <section className="ww-section"><div className="ww-container"><div className="max-w-2xl"><p className="ww-eyebrow mb-3"><PublicCopy text={"Why it helps"} /></p><h2 className="ww-title"><PublicCopy text={"Practical tools for a real wedding workflow"} /></h2></div><div className="mt-10 grid gap-5 md:grid-cols-3">{product.benefits.map((benefit) => <article key={benefit.title} className="ww-card p-7"><div className="ww-icon-orb mb-5"><Check size={22} aria-hidden="true" /></div><h3 className="text-xl font-semibold"><PublicCopy text={benefit.title} /></h3><p className="mt-3 leading-7 text-[#6f625b]"><PublicCopy text={benefit.text} /></p></article>)}</div></div></section>
      )}
      {product.id === 'photo-video-sharing' && <section className="ww-section ww-section-cream"><div className="ww-container"><p className="ww-eyebrow mb-3"><PublicCopy text={"Five connected experiences"} /></p><h2 className="ww-title max-w-3xl"><PublicCopy text={"Let guests contribute, interact and enjoy the moments together"} /></h2><nav aria-label={copy("Photo and video features")} className="mt-7 flex flex-wrap gap-2">{photoVideoSectionIds.map((id, index) => <a key={id} href={`#${id}`} className="ww-public-link ww-brand-border ww-focus rounded-full border bg-white px-4 py-2 text-sm font-semibold"><PublicCopy text={['Sharing','Gallery','Guestbook','Photo Booth','Live Slideshow'][index]} /></a>)}</nav><div className="mt-10 grid gap-5 md:grid-cols-2">{[
        ['sharing','Photo & Video Sharing','Guests scan your event QR code and upload photos or short videos from their phone. There is no separate app for them to install, keeping participation straightforward during the celebration.'],['gallery','Photo & Video Gallery','Shared moments come together in a dedicated event gallery for browsing. It provides one coherent view of guest contributions instead of leaving memories scattered across private messages.'],['guestbook','Digital Guestbook','Guests can leave written, audio or video messages and well wishes, in any combination. The Digital Guestbook is available for every active event.'],['photo-booth','Digital Photo Booth','The on-screen photo booth creates a playful capture moment for guests at the venue. It sits alongside sharing and guestbook features as part of the same event experience.'],['live-slideshow','Live Slideshow','Turn uploaded photos into a live slideshow for a venue screen during or after the event. New guest contributions and the shared gallery become part of the celebration rather than something seen only later.'],
      ].map(([id,title,text], index) => <article id={photoVideoSectionIds[index]} key={id} className="ww-card scroll-mt-24 p-7">{id !== 'live-slideshow' && <img src={`/images/photo-video-experiences/${id}.png`} alt="" aria-hidden="true" loading="lazy" width={144} height={144} style={{ display: 'block', width: 144, height: 144, maxWidth: '100%', objectFit: 'contain', marginBottom: 20 }} />}<h3 className="text-xl font-semibold"><PublicCopy text={title} /></h3><p className="mt-3 leading-7 text-[#6f625b]"><PublicCopy text={text} /></p></article>)}</div></div></section>}
      <section className="ww-section ww-section-espresso"><div className="ww-container grid gap-8 lg:grid-cols-[.75fr_1.25fr] lg:items-center"><div><p className="ww-eyebrow mb-3"><PublicCopy text={"How it connects"} /></p><h2 className="ww-title"><PublicCopy text={"One product, part of one platform"} /></h2></div><p className="text-lg leading-8 text-white/75"><PublicCopy text={product.connects} /></p></div></section>
      <section className="ww-section"><div className="ww-container"><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="ww-eyebrow mb-3"><PublicCopy text={"Related products"} /></p><h2 className="ww-title"><PublicCopy text={"Continue your planning flow"} /></h2></div><Link to="/products" className="ww-public-link ww-focus font-semibold"><PublicCopy text={"Explore all products →"} /></Link></div>{product.id === 'my-events' ? <MyEventsRelatedCards products={related} /> : (<div className="mt-9 grid gap-5 md:grid-cols-3">{related.map((item) => <Link key={item.id} to={item.path} className="ww-card ww-focus group p-6"><span className="ww-icon-orb mb-5"><item.icon size={22} aria-hidden="true" style={{ color: '#fff', stroke: '#fff' }} /></span><h3 className="text-lg font-semibold"><PublicCopy text={item.name} /></h3><p className="mt-2 text-sm leading-6 text-[#6f625b]"><PublicCopy text={item.lead} /></p></Link>)}</div>)}</div></section>
      {relevantEvents.length > 0 && <section className="ww-section ww-section-cream"><div className="ww-container"><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="ww-eyebrow mb-3"><PublicCopy text={"Useful for"} /></p><h2 className="ww-title"><PublicCopy text={"See this product in an event workflow"} /></h2></div><Link to="/events" className="ww-public-link ww-focus font-semibold"><PublicCopy text={"Explore all event types →"} /></Link></div>{product.id === 'my-events' ? <MyEventsWorkflowCards events={relevantEvents} /> : (<div className="mt-9 grid gap-5 md:grid-cols-3">{relevantEvents.map((eventType) => <Link key={eventType.id} to={eventType.path} className="ww-card ww-focus group p-6"><h3 className="text-lg font-semibold"><PublicCopy text={eventType.name} /></h3><p className="mt-2 text-sm leading-6 text-[#6f625b]"><PublicCopy text={eventType.lead} /></p><span className="ww-public-link mt-5 inline-flex items-center gap-2 font-semibold"><PublicCopy text={"View event guide "} /><ArrowRight size={16} aria-hidden="true" /></span></Link>)}</div>)}</div></section>}
      {product.id === 'my-events' ? <MyEventsFinalCta productName={ctaProductName} /> : (
      <section className="ww-section ww-section-cream text-center"><div className="ww-container max-w-3xl"><h2 className="ww-title"><PublicProductCta productName={ctaProductName}><PublicCopy text={"Start planning "} /><PublicCopy text={ctaProductName} /><PublicCopy text={" in one connected place"} /></PublicProductCta></h2><p className="ww-lead mt-5"><PublicCopy text={"Try Wedding Waitress free for seven days with up to 20 guests. No credit card required."} /></p><AuthGatedCtaLink to="/dashboard" alwaysSignUp className="ww-button-primary ww-focus mt-8"><PublicCopy text={"Start Planning Free "} /><ArrowRight size={18} aria-hidden="true" /></AuthGatedCtaLink></div></section>
      )}
    </main>
    <PublicFooter /><CookieBanner />
  </div>;
};
