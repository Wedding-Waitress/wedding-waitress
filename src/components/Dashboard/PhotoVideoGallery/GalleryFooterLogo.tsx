import React from 'react';
import brownLogo from '@/assets/wedding-waitress-brown-logo.png';
import screenLogo from '@/assets/gallery-footer-logo-screen.png';

interface Props {
  className?: string;
  /** 'white' (default) or 'brown' transparent logo. */
  tone?: 'white' | 'brown';
  enlarged?: boolean;
}

/** Wedding Waitress logo footer used on guest-facing gallery pages. */
export const GalleryFooterLogo: React.FC<Props> = ({ className = '', tone = 'white', enlarged = false }) => (
  <div className={`flex justify-center ${className}`}>
    <a
      href="https://weddingwaitress.com.au/"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Wedding Waitress"
    >
      <img
        src={tone === 'brown' ? brownLogo : enlarged ? screenLogo : '/wedding-waitress-logo.png'}
        alt="Wedding Waitress"
        className={tone === 'white' && enlarged ? 'h-[3.75rem] w-auto opacity-90' : 'h-10 w-auto opacity-90'}
        style={tone === 'brown' ? undefined : { filter: 'brightness(0) invert(1)' }}
        loading="lazy"
      />
    </a>
  </div>
);

export default GalleryFooterLogo;
