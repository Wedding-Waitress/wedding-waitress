import { ArrowRight } from 'lucide-react';
import { AuthGatedCtaLink } from '@/components/auth/AuthGatedCtaLink';
import { PublicCopy } from '@/i18n/PublicCopy';
import { PublicProductCta } from '@/i18n/PublicProductCta';
import { usePublicCopy } from '@/i18n/usePublicCopy';
export function MyEventsFinalCta({ productName, heading }: { productName: string; heading?: string }) {
  const copy = usePublicCopy();
  const trial = copy('Try Wedding Waitress free for seven days with up to 20 guests. No credit card required.');
  // Retain the existing complete translation; only separate its two sentences visually.
  const sentences = trial.match(/^(.+?[.!?。！？।])\s+(.+)$/u) || trial.match(/^(.+?[。！？।])(.+)$/u);
  return <section className="ww-section ww-section-cream text-center ww-my-events-final-cta"><div className="ww-container max-w-3xl"><h2 className="ww-title">{heading ?? <PublicProductCta productName={productName}><PublicCopy text="Start planning " /><PublicCopy text={productName} /><PublicCopy text=" in one connected place" /></PublicProductCta>}</h2><p className="ww-lead mt-5"><span className="ww-my-events-trial-line">{sentences ? sentences[1] : trial}</span>{sentences && <>{' '}<span className="ww-my-events-trial-line">{sentences[2]}</span></>}</p><AuthGatedCtaLink to="/dashboard" alwaysSignUp className="ww-button-primary ww-focus mt-8"><PublicCopy text="Start Planning Free " /><ArrowRight size={18} aria-hidden="true" /></AuthGatedCtaLink></div></section>;
}
