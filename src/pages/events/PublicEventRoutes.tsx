import { PublicCopy } from '@/i18n/PublicCopy';
import { PublicEventSentence } from '@/i18n/PublicEventSentence';
import { usePublicCopy } from '@/i18n/usePublicCopy';
import React from 'react';
import { ArrowRight, Building2, CakeSlice, Check, ChevronRight, Heart, HeartHandshake, Sparkles, TreePine } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AuthGatedCtaLink } from '@/components/auth/AuthGatedCtaLink';
import { Header } from '@/components/Layout/Header';
import { PublicFooter } from '@/components/Layout/PublicFooter';
import { SeoHead } from '@/components/SEO/SeoHead';
import { CookieBanner } from '@/components/ui/CookieBanner';
import { eventTypeById, publicEventTypes, PublicEventType, PublicEventTypeId } from '@/content/publicEventTypes';
import { publicProducts } from '@/content/publicProducts';
import '@/styles/PublicSite.css';
import { PublicPageHero } from '@/components/Layout/PublicPageHero';
import { publicHeroForRoute } from '@/config/publicHeroManifest';

const SITE_URL = 'https://weddingwaitress.com.au';
const iconByKey = { rings: HeartHandshake, sparkles: Sparkles, cake: CakeSlice, building: Building2, tree: TreePine, heart: Heart };

const EventTypeCard: React.FC<{ eventType: PublicEventType; featured?: boolean }> = ({ eventType, featured }) => {
  const Icon = iconByKey[eventType.icon];
  return <Link to={eventType.path} className={`ww-card ww-focus group flex h-full flex-col p-7 ${featured ? 'md:col-span-2 lg:col-span-2' : ''}`}>
    <span className="ww-icon-orb mb-5"><Icon size={23} aria-hidden="true" style={{ color: '#fff', stroke: '#fff' }} /></span>
    <h3 className="text-2xl font-semibold"><PublicCopy text={eventType.name} /></h3>
    <p className="mt-3 flex-1 leading-7 text-[#6f625b]"><PublicCopy text={eventType.lead} /></p>
    <span className="ww-public-link mt-6 inline-flex items-center gap-2 font-semibold"><PublicCopy text={"Explore "} /><PublicCopy text={eventType.shortName} /> <ArrowRight size={17} aria-hidden="true" /></span>
  </Link>;
};

const breadcrumbs = (eventType?: PublicEventType) => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
    { '@type': 'ListItem', position: 2, name: 'Event Types', item: `${SITE_URL}/events` },
    ...(eventType ? [{ '@type': 'ListItem', position: 3, name: eventType.name, item: `${SITE_URL}${eventType.path}` }] : []),
  ],
});

const serviceSchema = (name: string, description: string, path: string) => ({
  '@context': 'https://schema.org', '@type': 'Service', name, description,
  url: `${SITE_URL}${path}`, areaServed: { '@type': 'Country', name: 'Australia' },
  provider: { '@type': 'Organization', name: 'Wedding Waitress', url: SITE_URL },
});

export const EventsIndex: React.FC = () => {
  const copy = usePublicCopy();
  const wedding = publicEventTypes[0];
  const jsonLd = [
    { '@context': 'https://schema.org', '@type': 'WebPage', name: 'Event Planning Tools for Every Celebration | Wedding Waitress', description: 'Explore connected planning tools for weddings, engagements, parties, corporate events, seasonal celebrations and memorials.', url: `${SITE_URL}/events`, isPartOf: { '@type': 'WebSite', name: 'Wedding Waitress', url: SITE_URL } },
    serviceSchema('Event planning tools', 'Connected guest, seating, stationery, venue, schedule and memory-sharing tools for important gatherings.', '/events'),
    breadcrumbs(),
  ];
  return <div className="ww-public min-h-screen">
    <SeoHead title={copy("Event Planning Tools for Every Celebration | Wedding Waitress")} description={copy("Explore connected planning tools for weddings, engagements, parties, corporate events, seasonal celebrations and memorials.")} canonicalPath="/events" jsonLd={jsonLd} />
    <Header />
    <main>
      <PublicPageHero asset={publicHeroForRoute('/events')} eyebrow="Event types" title="Thoughtful tools for every kind of gathering" description="Wedding Waitress adapts its connected guest, venue, stationery and event-day tools to the celebration you are organising." breadcrumbs={<nav aria-label={copy("Breadcrumb")} className="ww-public-hero-breadcrumb mb-8 flex items-center gap-2 text-sm"><Link to="/" className="ww-focus"><PublicCopy text={"Home"} /></Link><ChevronRight size={15} aria-hidden="true" /><span><PublicCopy text={"Event Types"} /></span></nav>} />
      <section className="ww-section ww-section-cream"><div className="ww-container"><div className="max-w-3xl"><p className="ww-eyebrow mb-3"><PublicCopy text={"Choose your occasion"} /></p><h2 className="ww-title"><PublicCopy text={"No matter the occasion, we’ve got the tools for you."} /></h2><p className="ww-lead mt-5"><PublicCopy text={"Each guide connects practical products to the people, place and pace of that event."} /></p></div><div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">{publicEventTypes.map((eventType) => <EventTypeCard key={eventType.id} eventType={eventType} />)}</div></div></section>
      <section className="ww-section"><div className="ww-container grid gap-10 lg:grid-cols-[.82fr_1.18fr] lg:items-start"><div><p className="ww-eyebrow mb-3"><PublicCopy text={"One flexible platform"} /></p><h2 className="ww-title"><PublicCopy text={"The workflow changes with the occasion"} /></h2></div><div className="grid gap-5 sm:grid-cols-2">{[
        ['Use only what is useful','A small gathering may need invitations and a guest list. A formal event may also need seating, venue documents, schedules and guest lookup.'],
        ['Keep information connected','The same event and attendee details can support the products you choose without becoming separate, conflicting plans.'],
        ['Prepare practical handovers','Turn current information into clear references for venues, caterers, hosts, DJs, MCs and other suppliers.'],
        ['Give guests simple access','Supported QR and browser experiences help guests participate without downloading another app.'],
      ].map(([title,text]) => <article key={title} className="ww-card p-6"><h3 className="text-xl font-semibold"><PublicCopy text={title} /></h3><p className="mt-3 leading-7 text-[#6f625b]"><PublicCopy text={text} /></p></article>)}</div></div></section>
      <section className="ww-section ww-section-espresso text-center"><div className="ww-container max-w-3xl"><p className="ww-eyebrow mb-3"><PublicCopy text={"Your event, your workflow"} /></p><h2 className="ww-title"><PublicCopy text={"Bring the details together before the day begins"} /></h2><p className="mt-5 text-lg leading-8 text-white/75"><PublicCopy text={"Start free with up to 20 guests and explore the complete connected platform."} /></p><AuthGatedCtaLink to="/dashboard" alwaysSignUp className="ww-button-primary ww-focus mt-8"><PublicCopy text={"Start Planning Free "} /><ArrowRight size={18} aria-hidden="true" /></AuthGatedCtaLink></div></section>
    </main><PublicFooter /><CookieBanner />
  </div>;
};

const EventTypePage: React.FC<{ eventTypeId: PublicEventTypeId }> = ({ eventTypeId }) => {
  const copy = usePublicCopy();
  const eventType = eventTypeById(eventTypeId);
  if (!eventType) return null;
  const Icon = iconByKey[eventType.icon];
  const products = eventType.productIds.map((id) => publicProducts.find((product) => product.id === id)).filter((product): product is NonNullable<typeof product> => Boolean(product));
  const relatedEvents = eventType.relatedEventIds.map((id) => eventTypeById(id)).filter((item): item is PublicEventType => Boolean(item));
  const headingEventName = eventType.id === 'christmas-seasonal-events'
    ? 'Christmas & Seasonal Events'
    : eventType.id === 'memorials-celebrations-of-life'
      ? 'Memorials & Celebrations of Life'
    : eventType.shortName.toLowerCase();
  const jsonLd = [
    { '@context': 'https://schema.org', '@type': 'WebPage', name: eventType.seoTitle, description: eventType.metaDescription, url: `${SITE_URL}${eventType.path}`, isPartOf: { '@type': 'WebSite', name: 'Wedding Waitress', url: SITE_URL } },
    serviceSchema(`${eventType.name} planning tools`, eventType.metaDescription, eventType.path),
    breadcrumbs(eventType),
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: eventType.faqs.map((faq) => ({ '@type': 'Question', name: faq.question, acceptedAnswer: { '@type': 'Answer', text: faq.answer } })) },
  ];
  return <div className="ww-public min-h-screen">
    <SeoHead title={copy(eventType.seoTitle)} description={copy(eventType.metaDescription)} canonicalPath={eventType.path} jsonLd={jsonLd} />
    <Header />
    <main>
      <PublicPageHero
        asset={publicHeroForRoute(eventType.path)}
        eyebrow={eventType.eyebrow}
        title={eventType.h1}
        description={eventType.lead}
        breadcrumbs={<nav aria-label={copy("Breadcrumb")} className="ww-public-hero-breadcrumb mb-8 flex flex-wrap items-center gap-2 text-sm"><Link to="/" className="ww-focus"><PublicCopy text={"Home"} /></Link><ChevronRight size={15} aria-hidden="true" /><Link to="/events" className="ww-focus"><PublicCopy text={"Event Types"} /></Link><ChevronRight size={15} aria-hidden="true" /><span><PublicCopy text={eventType.name} /></span></nav>}
        actions={<><AuthGatedCtaLink to="/dashboard" alwaysSignUp className="ww-button-primary ww-focus"><PublicCopy text={"Start Planning Free "} /><ArrowRight size={18} aria-hidden="true" /></AuthGatedCtaLink><a href="#event-products" className="ww-button-hero-secondary ww-focus"><PublicCopy text={"See useful products"} /></a></>}
      />
      <section className="ww-section ww-section-cream"><div className="ww-container"><p className="ww-eyebrow mb-3"><PublicCopy text={"What needs attention"} /></p><h2 className="ww-title max-w-3xl"><PublicEventSentence kind={0} eventName={headingEventName}><PublicCopy text={"Plan around the realities of "} /><PublicCopy text={headingEventName} /></PublicEventSentence></h2><div className="mt-10 grid gap-5 md:grid-cols-3">{eventType.challenges.map((challenge) => <article key={challenge.title} className="ww-card p-7"><h3 className="text-xl font-semibold"><PublicCopy text={challenge.title} /></h3><p className="mt-3 leading-7 text-[#6f625b]"><PublicCopy text={challenge.text} /></p></article>)}</div></div></section>
      <section id="event-products" className="ww-section scroll-mt-24"><div className="ww-container"><div className="max-w-3xl"><p className="ww-eyebrow mb-3"><PublicCopy text={"Connected products"} /></p><h2 className="ww-title"><PublicCopy text={"A practical toolkit for this event"} /></h2><p className="ww-lead mt-5"><PublicCopy text={"Choose the products that match your format. They work from the same event information."} /></p></div><div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{products.map((product) => <Link key={product.id} to={product.path} className="ww-card ww-focus group p-6"><span className="ww-icon-orb mb-5"><product.icon size={22} aria-hidden="true" style={{ color: '#fff', stroke: '#fff' }} /></span><h3 className="text-xl font-semibold"><PublicCopy text={product.shortName} /></h3><p className="mt-3 text-sm leading-6 text-[#6f625b]"><PublicCopy text={product.demonstration} /></p><span className="ww-public-link mt-5 inline-flex items-center gap-2 font-semibold"><PublicCopy text={"View product "} /><ArrowRight size={16} aria-hidden="true" /></span></Link>)}</div></div></section>
      <section className="ww-section ww-section-espresso"><div className="ww-container"><p className="ww-eyebrow mb-3"><PublicCopy text={"How it works"} /></p><h2 className="ww-title max-w-3xl"><PublicCopy text={"From first details to a ready event"} /></h2><ol className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">{eventType.howItWorks.map((step,index) => <li key={step.title} className="ww-dark-surface rounded-3xl border border-white/15 p-6"><span className="text-sm font-bold text-[#d7b985]">0{index + 1}</span><h3 className="mt-4 text-xl font-semibold"><PublicCopy text={step.title} /></h3><p className="mt-3 text-sm leading-6 text-white/70"><PublicCopy text={step.text} /></p></li>)}</ol></div></section>
      <section className="ww-section"><div className="ww-container grid gap-10 lg:grid-cols-[1fr_.82fr]"><div><p className="ww-eyebrow mb-3"><PublicCopy text={"Practical benefits"} /></p><h2 className="ww-title"><PublicCopy text={"Clarity for hosts, guests and suppliers"} /></h2><div className="mt-8 space-y-5">{eventType.benefits.map((benefit) => <article key={benefit.title} className="flex gap-4"><span className="ww-icon-orb !h-11 !w-11"><Check size={18} aria-hidden="true" style={{ color: '#fff', stroke: '#fff' }} /></span><div><h3 className="text-lg font-semibold"><PublicCopy text={benefit.title} /></h3><p className="mt-1 leading-7 text-[#6f625b]"><PublicCopy text={benefit.text} /></p></div></article>)}</div></div><aside className="ww-card p-8"><p className="ww-eyebrow mb-3"><PublicCopy text={"Example workflow"} /></p><h2 className="text-2xl font-semibold"><PublicCopy text={eventType.example.title} /></h2><p className="mt-4 leading-8 text-[#6f625b]"><PublicCopy text={eventType.example.text} /></p></aside></div></section>
      <section className="ww-section ww-section-cream"><div className="ww-container max-w-4xl"><div className="text-center"><p className="ww-eyebrow mb-3"><PublicCopy text={"Frequently asked questions"} /></p><h2 className="ww-title"><PublicEventSentence kind={1} eventName={headingEventName}><PublicCopy text={"Planning "} /><PublicCopy text={headingEventName} /></PublicEventSentence></h2></div><div className="ww-event-faq-panel">{eventType.faqs.map((faq) => <details key={faq.question} className="group py-5"><summary className="relative min-h-[44px] cursor-pointer list-none pe-8 text-lg font-semibold marker:hidden"><PublicCopy text={faq.question} /><svg className="ww-event-faq-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg></summary><p className="mt-3 max-w-3xl leading-7 text-[#6f625b]"><PublicCopy text={faq.answer} /></p></details>)}</div></div></section>
      <section className="ww-section"><div className="ww-container"><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="ww-eyebrow mb-3"><PublicCopy text={"Related event types"} /></p><h2 className="ww-title"><PublicCopy text={"Explore another planning guide"} /></h2></div><Link to="/events" className="ww-public-link ww-focus font-semibold"><PublicCopy text={"Explore all event types →"} /></Link></div><div className="mt-9 grid gap-5 md:grid-cols-2">{relatedEvents.map((related) => <EventTypeCard key={related.id} eventType={related} />)}</div></div></section>
      <section className="ww-section ww-section-cream text-center"><div className="ww-container max-w-3xl"><h2 className="ww-title"><PublicEventSentence kind={2} eventName={headingEventName}><PublicCopy text={"Plan "} /><PublicCopy text={headingEventName} /><PublicCopy text={" in one connected place"} /></PublicEventSentence></h2><p className="mt-5 text-lg leading-8 text-[color:var(--ww-muted)]"><PublicCopy text={"Try Wedding Waitress free for seven days with up to 20 guests. No credit card required."} /></p><AuthGatedCtaLink to="/dashboard" alwaysSignUp className="ww-button-primary ww-focus mt-8"><PublicCopy text={"Start Planning Free "} /><ArrowRight size={18} aria-hidden="true" /></AuthGatedCtaLink></div></section>
    </main><PublicFooter /><CookieBanner />
  </div>;
};

export const EventWeddings = () => <EventTypePage eventTypeId="weddings" />;
export const EventEngagements = () => <EventTypePage eventTypeId="engagements" />;
export const EventBirthdaysParties = () => <EventTypePage eventTypeId="birthdays-parties" />;
export const EventCorporateEvents = () => <EventTypePage eventTypeId="corporate-events" />;
export const EventChristmasSeasonal = () => <EventTypePage eventTypeId="christmas-seasonal-events" />;
export const EventMemorials = () => <EventTypePage eventTypeId="memorials-celebrations-of-life" />;
