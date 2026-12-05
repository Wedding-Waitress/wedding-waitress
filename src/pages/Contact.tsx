import { Link } from 'react-router-dom';
import { PublicCopy } from '@/i18n/PublicCopy';
import { ContactForm } from '@/components/ContactForm';
import { Header } from '@/components/Layout/Header';
import { PublicFooter } from '@/components/Layout/PublicFooter';
import { SeoHead } from '@/components/SEO/SeoHead';
import { CookieBanner } from '@/components/ui/CookieBanner';
import '@/styles/PublicSite.css';
import '@/styles/ContactHeroPolish.css';
import { PublicPageHero } from '@/components/Layout/PublicPageHero';
import { publicHeroForRoute } from '@/config/publicHeroManifest';

export const Contact = () => {
  const schema = { '@context': 'https://schema.org', '@type': 'ContactPage', name: 'Contact Wedding Waitress', url: 'https://weddingwaitress.com.au/contact' };
  return <div className="ww-public ww-contact-page min-h-screen"><SeoHead title="Contact Wedding Waitress | Product & Planning Help" description="Contact Wedding Waitress for help with the platform, plans, guest management, seating, stationery and wedding-day planning tools." canonicalPath="/contact" jsonLd={schema} /><Header /><main><PublicPageHero compact asset={publicHeroForRoute('/contact')} eyebrow="Contact" title="How can we help?" description="Ask about the platform, product features or choosing the right plan for your wedding or event." /><section className="ww-section ww-section-cream"><div className="ww-container grid gap-10 lg:grid-cols-[.75fr_1.25fr]"><div><p className="ww-lead"><PublicCopy text={"Ask us about planning your wedding or event, or getting the most from Wedding Waitress."} /></p><div className="ww-dark-surface mt-8 rounded-3xl bg-[#2b1711] p-7 text-white"><h2 className="text-xl font-semibold"><PublicCopy text={"Planning an event?"} /></h2><p className="mt-3 leading-7 text-white/70"><PublicCopy text={"Include the product you are using and a short description of what you need help with. Please do not include passwords or payment-card details."} /></p></div></div><div><h2 id="contact-form-heading" className="ww-title mb-8"><PublicCopy text={"Contact Us"} /></h2><div className="ww-card p-6 md:p-9"><ContactForm /></div><p className="mt-5"><Link to="/faq" className="ww-public-link ww-focus inline-flex min-h-[44px] items-center font-semibold"><PublicCopy text={"Frequently Asked Questions"} /></Link></p></div></div></section></main><PublicFooter /><CookieBanner /></div>;
};
