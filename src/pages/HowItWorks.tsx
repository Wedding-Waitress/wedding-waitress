import { HowItWorksStagePhoto } from '@/components/Layout/HowItWorksStagePhoto';
import '@/styles/HowItWorksStages.css';
import { PublicCopy } from '@/i18n/PublicCopy';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AuthGatedCtaLink } from '@/components/auth/AuthGatedCtaLink';
import { Header } from '@/components/Layout/Header';
import { PublicFooter } from '@/components/Layout/PublicFooter';
import { SeoHead } from '@/components/SEO/SeoHead';
import { CookieBanner } from '@/components/ui/CookieBanner';
import '@/styles/PublicSite.css';
import { PLANNING_WORKFLOW_STEPS, type PlanningWorkflowTabId } from '@/config/planningWorkflow';
import { PublicPageHero } from '@/components/Layout/PublicPageHero';
import { publicHeroForRoute } from '@/config/publicHeroManifest';

const publicWorkflowPaths: Record<PlanningWorkflowTabId, string> = {
  'my-events': '/my-events',
  dashboard: '/event-budget-planner',
  'table-list': '/tables',
  'guest-list': '/guest-list',
};

const stages = [
  ...PLANNING_WORKFLOW_STEPS.map((step) => ({
    title: step.label,
    text: step.instruction,
    links: [[step.label, publicWorkflowPaths[step.id]]] as readonly (readonly [string, string])[],
  })),
  { title: 'Design and Prepare Everything', text: 'Create invitations, cards, signage, floor plans, place cards, seating references and kitchen-ready dietary lists from the same event data.', links: [['Invitations & Cards','/invitations-cards'],['Floor Plans','/floor-plan'],['Seating Chart Signs','/seating-chart-signs'],['Name Place Cards','/name-place-cards'],['Dietary Requirements','/dietary-requirements']] },
  { title: 'Share With Guests and Run Your Day', text: 'Help guests find seats, brief your DJ and MC, share the run sheet, and bring guest photos, messages and the live slideshow together.', links: [['QR Seating','/qr-code-seating-chart'],['Run Sheet','/running-sheet'],['Group Photo List','/photo-group-list'],['Photo & Video Sharing','/photo-video-sharing'],['Digital Guestbook','/photo-video-sharing#guestbook'],['Live Slideshow','/live-slideshow'],['DJ & MC Questionnaire','/dj-mc-questionnaire']] },
] as const;

export const HowItWorks = () => (
  <div className="ww-public min-h-screen">
    <SeoHead title="How Wedding Waitress Works | One Connected Wedding Plan" description="See how to create your event, plan its budget, create tables, add guests, prepare every detail and run the wedding day in six connected stages." canonicalPath="/how-it-works" />
    <Header />
    <main>
      <PublicPageHero asset={publicHeroForRoute('/how-it-works')} eyebrow="How it works" title="Six stages from first plan to wedding day" description="Wedding Waitress keeps the information you add connected, so each step supports the stationery, seating, supplier and guest experiences that follow." actions={<AuthGatedCtaLink to="/dashboard" alwaysSignUp className="ww-button-primary ww-focus"><PublicCopy text={"Start Planning Free "} /><ArrowRight size={18} aria-hidden="true" /></AuthGatedCtaLink>} />
      <section className="ww-section ww-how-process ww-how-photo-stages" data-ww-process>
        <div className="ww-container space-y-8">
          {stages.map((stage,index) => (
            <article key={stage.title} data-ww-process-stage className="ww-card ww-how-stage-card">
              <HowItWorksStagePhoto index={index} />
              <div className="ww-how-stage-copy">
                <p className="ww-eyebrow mb-2"><PublicCopy text={"Stage "} />{index + 1}</p>
                <h2 className="text-2xl font-semibold"><PublicCopy text={stage.title} /></h2>
                <p className="mt-3 leading-7 text-[#6f625b]"><PublicCopy text={stage.text} /></p>{index===5&&<p className="mt-3 leading-7 text-[#6f625b]"><PublicCopy text="Share photo call out cards with your MC or photographer." /></p>}
              </div>
              <div className="ww-how-stage-tools">
                {stage.links.map(([label,path]) => <Link key={path} to={path} className="ww-public-link ww-brand-border ww-focus rounded-full border px-4 py-2 text-sm font-semibold hover:bg-[#f6efe5]"><PublicCopy text={label} /></Link>)}
              </div>
            </article>
          ))}
        </div>
      </section>
      <section className="ww-section ww-section-cream text-center">
        <div className="ww-container max-w-3xl">
          <h2 className="ww-title"><PublicCopy text={"Begin with the details you already know"} /></h2>
          <p className="ww-lead mt-5"><PublicCopy text={"Try the complete platform for seven days with up to 20 guests. No credit card required."} /></p>
          <AuthGatedCtaLink to="/dashboard" alwaysSignUp className="ww-button-primary ww-focus mt-8"><PublicCopy text={"Start Planning Free "} /><ArrowRight size={18} aria-hidden="true" /></AuthGatedCtaLink>
        </div>
      </section>
    </main>
    <PublicFooter />
    <CookieBanner />
  </div>
);
