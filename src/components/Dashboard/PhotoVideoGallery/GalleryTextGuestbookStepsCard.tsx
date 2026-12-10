// How the unified Digital Guestbook works — 4 simple visual steps.
import React from 'react';
import { Card } from '@/components/ui/card';
import { QrCode, ListChecks, Printer, Images, HelpCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import managementStyles from './photoVideoSharingManagement.module.css';

const STEPS = [
  { icon: Printer, title: 'Design and print your QR card', text: 'Create a small card with your event’s Photo & Video Sharing QR code and simple instructions. Print copies for your tables or display them around your venue.' },
  { icon: QrCode, title: 'Scan the QR code', text: 'Guests scan the card’s QR code or open the event link on their phone to access your event’s sharing page.' },
  { icon: ListChecks, title: 'Choose what to share', text: 'Guests can upload photos and videos, leave written, audio or video messages in the Digital Guestbook, or enjoy the Digital Photo Booth.' },
  { icon: Images, title: 'Enjoy your shared memories', text: 'Find every contribution in Shared Event Memories on Photo & Video Sharing. Read and download messages in Digital Guestbook, or display your memories in Live Slideshow.' },

];

export const GalleryTextGuestbookStepsCard: React.FC<{ appearance?: 'default' | 'espresso-glass' }> = ({ appearance = 'default' }) => {
  const isGlass = appearance === 'espresso-glass';
  return (
  <Card data-guestbook-steps className={cn('h-full p-5 sm:p-6 space-y-6 overflow-hidden', isGlass && managementStyles.glassCard)} data-appearance={isGlass ? appearance : undefined}>
    <div className="min-w-0">
      <h2 className={cn('text-xl font-bold flex items-center gap-2', isGlass && managementStyles.galleryViewHeading)} style={isGlass ? undefined : { color: '#000000' }}>
        <HelpCircle className={cn('h-5 w-5 text-[#967A59] shrink-0', isGlass && managementStyles.galleryWarmIcon)} strokeWidth={1.8} /> How the Digital Guestbook Works
      </h2>
      <p className={cn('text-sm mt-1 break-words', isGlass && [managementStyles.gallerySecondaryText, managementStyles.sharingHeadingDescription])} style={isGlass ? undefined : { color: '#1a1a1a' }}>
        From a printed QR card to a collection of event memories.
      </p>
    </div>

    <ol className="space-y-4">
      {STEPS.map((s, i) => (
        <li key={s.title} className="flex items-start gap-3 min-w-0">
          <div data-guestbook-step-icon className={cn('w-10 h-10 rounded-full bg-[#967A59]/10 flex items-center justify-center shrink-0', isGlass && managementStyles.guestbookStepIcon)}>
            <s.icon className={cn('h-5 w-5 text-[#967A59]', isGlass && managementStyles.galleryWarmIcon)} strokeWidth={1.8} />
          </div>
          <div className="min-w-0">
            <p className={cn('text-sm font-semibold text-[#1D1D1F] break-words', isGlass && managementStyles.galleryViewHeading)}>{i + 1}. {s.title}</p>
            <p className={cn('text-sm text-[#6E6E73] mt-1 break-words', isGlass && managementStyles.gallerySecondaryText)}>{s.text}</p>
          </div>
        </li>
      ))}
    </ol>
  </Card>
  );
};

export default GalleryTextGuestbookStepsCard;
