import { usePublicCopy } from '@/i18n/usePublicCopy';
import { publicHowStageImageSources } from '@/i18n/publicHowStageImageCopy';

const filenames = ['stage-1-my-events', 'stage-2-event-budget', 'stage-3-tables', 'stage-4-guest-list-rsvp', 'stage-5-design-prepare', 'stage-6-share-run-day'] as const;
export function HowItWorksStagePhoto({ index }: { index: number }) {
  const copy = usePublicCopy();
  const base = '/images/how-it-works-stages/' + filenames[index];
  return <div className="ww-how-stage-photo">
    <picture><source type="image/webp" srcSet={base + '-480.webp 480w, ' + base + '-960.webp 960w'} sizes="(min-width: 1212px) 354px, (min-width: 768px) calc(30vw - 9.6px), calc(100vw - 32px)" />
      <img src={base + '.png'} alt={copy(publicHowStageImageSources[index])} loading="lazy" decoding="async" width="1536" height="1024" />
    </picture>
  </div>;
}
