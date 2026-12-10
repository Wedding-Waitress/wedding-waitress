// How the Digital Photo Booth works — 4 simple visual steps.
import React from 'react';
import { Card } from '@/components/ui/card';
import { QrCode, Camera, Palette, Download, HelpCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import managementStyles from './photoVideoSharingManagement.module.css';

const STEPS = [
  { icon: Palette, title: 'Prepare your Photo Booth', text: 'Customise the photo strip background and footer below, then print or share your event’s QR code.' },
  { icon: QrCode, title: 'Scan and open the Photo Booth', text: 'Guests scan the QR code or open the event link on their phone or tablet, select Photo Booth and allow camera access.' },
  { icon: Camera, title: 'Capture four poses', text: 'Start the four-photo strip and follow the on-screen countdown. Each pose becomes part of your finished strip.' },
  { icon: Download, title: 'Review, download and save', text: 'Review the result or retake it, then choose Download and Save. The finished strip and original photos are saved to your event gallery.' },

];

export const GalleryPhotoBoothStepsCard: React.FC<{ appearance?: 'default' | 'espresso-glass' }> = ({ appearance = 'default' }) => {
  const isGlass = appearance === 'espresso-glass';
  return (
  <Card data-photo-booth-steps className={cn('h-full p-5 sm:p-6 space-y-6 overflow-hidden', isGlass && managementStyles.glassCard)} data-appearance={isGlass ? appearance : undefined}>
    <div className="min-w-0">
      <h2 className={cn('text-xl font-bold flex items-center gap-2', isGlass && managementStyles.galleryViewHeading)} style={isGlass ? undefined : { color: '#000000' }}>
        <HelpCircle className={cn('h-5 w-5 text-[#967A59] shrink-0', isGlass && managementStyles.galleryWarmIcon)} /> How the Digital Photo Booth Works
      </h2>
      <p className={cn('text-sm mt-1 break-words', isGlass && [managementStyles.gallerySecondaryText, managementStyles.sharingHeadingDescription])} style={isGlass ? undefined : { color: '#1a1a1a' }}>
        Four simple steps from setting the scene to sharing the memories.
      </p>
    </div>

    <ol className="space-y-4">
      {STEPS.map((s, i) => (
        <li key={s.title} className="flex items-start gap-3 min-w-0">
          <div data-photo-booth-step-icon className={cn('w-10 h-10 rounded-full bg-[#967A59]/10 flex items-center justify-center shrink-0', isGlass && managementStyles.guestbookStepIcon)}>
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

export default GalleryPhotoBoothStepsCard;
