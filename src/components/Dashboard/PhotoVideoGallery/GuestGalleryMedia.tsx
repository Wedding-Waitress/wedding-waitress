import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { BrowseItem } from './GuestBrowseGallery';

export function GuestGalleryMedia({ item, slideshow, onEnded, onRetry }: {
  item: BrowseItem; slideshow: boolean; onEnded: () => void; onRetry: () => void;
}) {
  const { t } = useTranslation('common');
  const media = useRef<HTMLMediaElement | null>(null);
  const playback = useRef<{ url: string; seconds: number; playing: boolean; resume: { seconds: number; playing: boolean } | null }>({ url: item.signed_url, seconds: 0, playing: false, resume: null });
  if (playback.current.url !== item.signed_url) {
    playback.current.resume = { seconds: playback.current.seconds, playing: playback.current.playing };
    playback.current.url = item.signed_url;
  }
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [item.signed_url]);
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
  const playbackEvents = {
    onTimeUpdate: (event: React.SyntheticEvent<HTMLMediaElement>) => {
      if (!playback.current.resume) playback.current.seconds = event.currentTarget.currentTime;
    },
    onPlay: () => { if (!playback.current.resume) playback.current.playing = true; },
    onPause: () => { if (!playback.current.resume) playback.current.playing = false; },
    onLoadedMetadata: (event: React.SyntheticEvent<HTMLMediaElement>) => {
      const resume = playback.current.resume;
      if (!resume) return;
      const element = event.currentTarget;
      const seconds = Number.isFinite(element.duration) ? Math.min(resume.seconds, Math.max(0, element.duration - 0.05)) : resume.seconds;
      element.currentTime = seconds;
      playback.current.resume = null;
      playback.current.seconds = seconds;
      if (resume.playing) void element.play().catch(() => {});
      else element.pause();
    },
  };
  return <>
    {item.kind === 'audio' ? <audio {...playbackEvents} ref={element => { media.current = element; }} src={item.signed_url} controls autoPlay onError={fail} onEnded={onEnded} className="absolute top-1/2 left-[10%] w-[80%]" /> :
      item.kind === 'video' ? <video {...playbackEvents} ref={element => { media.current = element; }} src={item.signed_url} controls={!slideshow} autoPlay playsInline muted={slideshow} onError={fail} onEnded={onEnded} className="absolute inset-0 w-full h-full object-contain" /> :
      <img src={item.signed_url} alt={item.caption || `Shared by ${item.uploader_name?.trim() || 'A guest'}`} onError={fail} className="absolute inset-0 w-full h-full object-contain" />}
    {failed && <div role="alert" className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-black text-white">
      <p>{t('error')}</p><button type="button" className="underline" onClick={onRetry}>{t('retry')}</button>
    </div>}
  </>;
}
