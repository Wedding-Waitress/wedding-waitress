import React, { useEffect, useRef, useState } from 'react';
import { Play } from 'lucide-react';
import type { BrowseItem } from './GuestBrowseGallery';

/** Decode nearby images only; video posters are small server-generated images, never video downloads. */
export function GuestGalleryThumbnail({ item, children }: { item: BrowseItem; children?: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (typeof IntersectionObserver === 'undefined') { setVisible(true); return; }
    const observer = new IntersectionObserver(entries => {
      setVisible(entries.some(entry => entry.isIntersecting));
    }, { rootMargin: '200px' });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return <div ref={ref} className="w-full h-full">
    {children ? visible && children : item.kind === 'photo' ? visible && <img src={item.signed_url} alt={item.caption || 'Shared memory'} loading="lazy" decoding="async" className="w-full h-full object-cover" /> :
      <>{visible && item.kind === 'video' && item.thumbnail_url && <img src={item.thumbnail_url} alt={item.caption || 'Shared memory'} loading="lazy" decoding="async" className="absolute inset-0 w-full h-full object-cover" />}<span className="absolute inset-0 flex items-center justify-center bg-black/25"><Play className="h-7 w-7 text-white" fill="white" /></span></>}
  </div>;
}
