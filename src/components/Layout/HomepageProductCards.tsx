import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { homepageProducts } from '@/content/homepageProducts';
import { PublicCopy } from '@/i18n/PublicCopy';
import { usePublicCopy } from '@/i18n/usePublicCopy';
import '@/styles/HomepageProducts.css';

export function HomepageProductCards() {
  const copy = usePublicCopy();
  return <div className="ww-home-product-grid mt-10" data-homepage-product-grid>
    {homepageProducts.map(product => <article key={product.id} className="ww-card ww-home-product-card" data-homepage-product={product.id}>
      <div className="ww-home-product-media">
        <picture><source srcSet={product.imageAvif} type="image/avif" /><img src={product.image} alt="" loading="lazy" decoding="async" width="1600" height="900" /></picture>
        <div className="ww-home-product-title"><h3><PublicCopy text={product.title} /></h3></div>
      </div>
      <div className="ww-home-product-body">
        <p><PublicCopy text={product.description} /></p>
        <Link to={product.href} className="ww-public-link ww-focus ww-home-product-link" aria-label={copy('Explore {{product}}').replace('{{product}}', copy(product.title))}>
          <PublicCopy text="Explore " /><ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </article>)}
    {[1, 2].map(number => <article key={number} className="ww-card ww-home-product-card ww-home-product-coming" data-homepage-coming-soon>
      <div className="ww-home-product-media"><span className="ww-home-coming-question" aria-hidden="true">?</span><div className="ww-home-product-title"><h3><PublicCopy text="Coming Soon" /></h3></div></div>
      <div className="ww-home-product-body" aria-hidden="true" />
    </article>)}
  </div>;
}
