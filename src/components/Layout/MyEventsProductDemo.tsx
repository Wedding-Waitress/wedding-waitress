import { CalendarDays, MapPin, Users, Heart, Clock3 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PublicCopy } from '@/i18n/PublicCopy';
import { publicMyEventsPreviewRows } from '@/i18n/publicMyEventsPreviewCopy';
import '@/styles/MyEventsProductDemo.css';

export function MyEventsProductDemo({ description }: { description: string }) {
  const { i18n } = useTranslation();
  const language = (i18n.resolvedLanguage || i18n.language || 'en').split('-')[0];
  const labels = publicMyEventsPreviewRows[language] || publicMyEventsPreviewRows.en;
  const date = new Intl.DateTimeFormat(language, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date('2027-09-18T12:00:00Z'));
  return <section id="product-demo" className="ww-section ww-my-events-demo scroll-mt-24">
    <div className="ww-container ww-my-events-demo-layout">
      <figure className="ww-event-preview" aria-label={labels[0]}>
        <figcaption className="ww-event-preview-caption">{labels[1]}</figcaption>
        <div className="ww-event-preview-heading"><CalendarDays size={22} aria-hidden="true" /><h3><PublicCopy text="My Events" /></h3></div>
        <div className="ww-event-preview-name"><Heart size={20} aria-hidden="true" /><span>Alex &amp; Jamie</span></div>
        <div className="ww-event-preview-date"><CalendarDays size={16} aria-hidden="true" /><span><span className="sr-only">{labels[2]}: </span>{date}</span></div>
        <div className="ww-event-preview-countdown"><span className="ww-event-preview-ring"><strong>287</strong></span><span><Clock3 size={16} aria-hidden="true" />{labels[5]}</span></div>
        <dl className="ww-event-preview-details">
          <div><dt><MapPin size={17} aria-hidden="true" />{labels[3]}</dt><dd>Willowglass Gardens</dd></div>
          <div><dt><Users size={17} aria-hidden="true" />{labels[4]}</dt><dd>120</dd></div>
        </dl>
        <div className="ww-event-preview-schedule" aria-hidden="true"><span><i />{labels[6]}</span><span><i />{labels[7]}</span></div>
      </figure>
      <div className="ww-my-events-demo-copy"><p className="ww-eyebrow mb-3"><PublicCopy text="What you can do" /></p><h2 className="ww-title"><PublicCopy text="Make this part of planning feel simpler" /></h2><p className="ww-lead mt-5"><PublicCopy text={description} /></p></div>
    </div>
    <picture className="ww-my-events-demo-florals" aria-hidden="true"><source type="image/avif" srcSet="/images/homepage-wendy/florals-right-164.avif 164w, /images/homepage-wendy/florals-right-328.avif 328w" sizes="(max-width: 639px) 130px, 210px" /><img src="/images/homepage-wendy/florals-right-328.webp" width="328" height="443" alt="" loading="lazy" decoding="async" /></picture>
  </section>;
}
