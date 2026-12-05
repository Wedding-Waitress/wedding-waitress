import { PublicCopy } from '@/i18n/PublicCopy';
import { usePublicCopy } from '@/i18n/usePublicCopy';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Header } from '@/components/Layout/Header';
import { PublicFooter } from '@/components/Layout/PublicFooter';
import { SeoHead } from '@/components/SEO/SeoHead';
import { CookieBanner } from '@/components/ui/CookieBanner';
import { productsByGroup } from '@/content/publicProducts';
import '@/styles/PublicSite.css';
import '@/styles/ProductsCards.css';
import { PublicPageHero } from '@/components/Layout/PublicPageHero';
import { publicHeroForRoute } from '@/config/publicHeroManifest';

const PHOTO_VIDEO_SHARING_CARD_IMAGE = '/images/public-heroes/photo-video-sharing.jpg';

export const Products = () => {
  const copy = usePublicCopy();
  const itemList = { '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: productsByGroup.flatMap((group) => group.products).map((product, index) => ({ '@type': 'ListItem', position: index + 1, name: copy(product.name), url: `https://weddingwaitress.com.au${product.path}` })) };
  return <div className="ww-public min-h-screen"><SeoHead title={copy("All Wedding Planning Products | Wedding Waitress")} description={copy("Explore Wedding Waitress tools for planning, guests, seating, stationery and photos.")} canonicalPath="/products" jsonLd={itemList} /><Header /><main>
    <PublicPageHero asset={publicHeroForRoute('/products')} eyebrow="The complete platform" title="All your tools. One connected wedding plan." description="Plan budgets, guests and seating, create stationery and venue references, coordinate the day and bring guest memories together without managing a stack of disconnected products." />
    {productsByGroup.map((group, groupIndex) => <section key={group.name} className={`ww-section ww-products-card-section ${groupIndex % 2 ? 'ww-section-cream' : ''}`}><div className="ww-container"><div className="mb-9 flex items-end justify-between gap-4"><div><p className="ww-eyebrow mb-2">0{groupIndex + 1}</p><h2 className="ww-title"><PublicCopy text={group.name} /></h2></div><p className="hidden max-w-md text-start text-sm leading-6 text-[#6f625b] md:block"><PublicCopy text={"Every product shares the event information it needs with the rest of Wedding Waitress."} /></p></div><div className="ww-products-card-grid">{group.products.map((product) => <Link key={product.id} to={product.path} className="ww-card ww-focus group ww-home-product-card"><div className="ww-home-product-media"><img src={product.id === 'photo-video-sharing' ? PHOTO_VIDEO_SHARING_CARD_IMAGE : product.image} alt={copy(product.imageAlt)} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" /></div><div className="ww-home-product-body"><h3 className="ww-home-product-title"><PublicCopy text={product.name} /></h3><p className="text-[#6f625b]"><PublicCopy text={product.demonstration} /></p><span className="ww-product-link ww-home-product-link"><PublicCopy text={"Learn More "} /><ArrowRight size={17} aria-hidden="true" /></span></div></Link>)}</div></div></section>)}
  </main><PublicFooter /><CookieBanner /></div>;
};
