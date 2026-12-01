import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { BrowseItem } from './GuestBrowseGallery';

export function GuestGalleryMedia({ item, slideshow, onEnded, onRetry }: {
  item: BrowseItem; slideshow: boolean; onEnded: () => void; onRetry: () => void;
}) {
  const { t } = useTranslation('common');
  const media = useRef<HTMLMediaElement | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const element = media.current;
    return () => {
      // Removing a DOM node alone can leave detached media downloading/playing.
      element?.pause();
      element?.removeAttribute('src');
      element?.load();
    };
  }, []);
  const fail = () => setFailed(true);
  return <>
    {item.kind === 'audio' ? <audio ref={element => { media.current = element; }} src={item.signed_url} controls autoPlay onError={fail} onEnded={onEnded} className="absolute top-1/2 left-[10%] w-[80%]" /> :
      item.kind === 'video' ? <video ref={element => { media.current = element; }} src={item.signed_url} controls={!slideshow} autoPlay playsInline muted={slideshow} onError={fail} onEnded={onEnded} className="absolute inset-0 w-full h-full object-contain" /> :
      <img src={item.signed_url} alt={item.caption || `Shared by ${item.uploader_name?.trim() || 'A guest'}`} onError={fail} className="absolute inset-0 w-full h-full object-contain" />}
    {failed && <div role="alert" className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-black text-white">
      <p>{t('error')}</p><button type="button" className="underline" onClick={onRetry}>{t('retry')}</button>
    </div>}
  </>;
}
