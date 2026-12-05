import type { PublicProduct } from '@/content/publicProducts';
import { PublicCopy } from '@/i18n/PublicCopy';
import '@/styles/MyEventsBenefits.css';

const backgrounds = ['event-overview', 'connected-workspace', 'planning-pace'] as const;
export function MyEventsBenefits({ benefits }: Pick<PublicProduct, 'benefits'>) {
  return <section className="ww-section ww-my-events-benefits"><div className="ww-container"><div className="max-w-2xl"><p className="ww-eyebrow mb-3"><PublicCopy text="Why it helps" /></p><h2 className="ww-title"><PublicCopy text="Practical tools for a real wedding workflow" /></h2></div><div className="mt-10 grid gap-5 md:grid-cols-3">{benefits.map((benefit, index) => <article key={benefit.title} className="ww-card ww-my-events-benefit">
    <img className="ww-my-events-benefit-art" src={'/images/my-events-benefits/' + backgrounds[index] + '-960.webp'} srcSet={'/images/my-events-benefits/' + backgrounds[index] + '-480.webp 480w, /images/my-events-benefits/' + backgrounds[index] + '-960.webp 960w'} sizes="(min-width: 1212px) 380px, (min-width: 768px) calc((100vw - 72px) / 3), calc(100vw - 32px)" alt="" aria-hidden="true" loading="lazy" decoding="async" width="960" height="640" />
    <div className="ww-my-events-benefit-copy"><h3 className="text-xl font-semibold"><PublicCopy text={benefit.title} /></h3><p className="mt-3 leading-7 text-[#6f625b]"><PublicCopy text={benefit.text} /></p></div>
  </article>)}</div></div></section>;
}
