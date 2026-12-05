import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { homepageProducts } from '@/content/homepageProducts';
import { homepageFeatureImages } from '@/content/homepageFeatureImages';
import { PublicCopy } from '@/i18n/PublicCopy';
import { usePublicCopy } from '@/i18n/usePublicCopy';
import '@/styles/HomepageProducts.css';

function FeaturePhoto({ index }: { index: number }) {
  const copy = usePublicCopy();
  const photo = homepageFeatureImages[index];
  const base = '/images/homepage-features/' + photo.stem;
  return <div className="ww-home-product-media"><img
    src={base + '-960.webp'} srcSet={base + '-480.webp 480w, ' + base + '-960.webp 960w'}
    sizes="(min-width: 1800px) 424px, (min-width: 1024px) calc((100vw - 148px) / 4), (min-width: 640px) calc((100vw - 88px) / 2), calc(100vw - 40px)"
    alt={copy(photo.alt)} loading="lazy" decoding="async" width="960" height="640" />
  </div>;
}

export function HomepageProductCards() {
  const copy = usePublicCopy();
  return <div className="ww-home-product-grid mt-10" data-homepage-product-grid>
    {homepageProducts.map((product, index) => <article key={product.id} className="ww-card ww-home-product-card" data-homepage-product={product.id}>
      <FeaturePhoto index={index} />
      <div className="ww-home-product-body">
        <h3 className="ww-home-product-title"><PublicCopy text={product.title} /></h3>
        <p><PublicCopy text={product.description} /></p>
        <Link to={product.href} className="ww-public-link ww-focus ww-home-product-link" aria-label={copy('Explore {{product}}').replace('{{product}}', copy(product.title))}>
          <PublicCopy text="Explore " /><ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </article>)}
    {[22, 23].map(index => <article key={index} className="ww-card ww-home-product-card ww-home-product-coming" data-homepage-coming-soon>
      <FeaturePhoto index={index} />
      <div className="ww-home-product-body"><h3 className="ww-home-product-title"><PublicCopy text="Coming Soon" /></h3></div>
    </article>)}
  </div>;
}
