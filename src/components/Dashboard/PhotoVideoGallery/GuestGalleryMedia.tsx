import {guestDownloadCopyUrl} from './guestOriginalUrl';
import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Loader2 } from 'lucide-react';
import type { BrowseItem } from './GuestBrowseGallery';

export function GuestGalleryMedia({ item, slideshow, onEnded, onRetry, originalFilename }: {
  item: BrowseItem; slideshow: boolean; originalFilename?: string; onEnded: () => void; onRetry: () => void;
}) {
  const { t } = useTranslation('common');
  const source = item.kind === 'video' ? (item.playback_url || item.signed_url) : item.kind === 'photo' ? guestDownloadCopyUrl(item.signed_url,originalFilename || item.storage_path?.split('/').pop() || 'original.jpg') : item.signed_url;
  const [waiting, setWaiting] = useState(item.kind !== 'photo');
  const media = useRef<HTMLMediaElement | null>(null);
  const failedRef = useRef(false);
  const playback = useRef<{ url: string; seconds: number; playing: boolean; resume: { seconds: number; playing: boolean } | null }>({ url: source, seconds: 0, playing: false, resume: null });
  if (playback.current.url !== source) {
    playback.current.resume = { seconds: playback.current.seconds, playing: playback.current.playing || (item.kind === 'video' && failedRef.current) };
    failedRef.current = false;
    playback.current.url = source;
  }
  const [failed, setFailed] = useState(false);
  useEffect(() => { setFailed(false); setWaiting(item.kind !== 'photo'); }, [source, item.kind]);
  useEffect(() => {
    if (!waiting || failed || item.kind === 'photo') return;
    const timer = window.setTimeout(() => { failedRef.current = true; setFailed(true); }, 40000);
    return () => window.clearTimeout(timer);
  }, [waiting, failed, item.kind]);
  useEffect(() => {
    const element = media.current;
    return () => {
      // Removing a DOM node alone can leave detached media downloading/playing.
      element?.pause();
      element?.removeAttribute('src');
      element?.load();
    };
  }, []);
  const fail = () => { failedRef.current = true; setFailed(true); };
  const playbackEvents = {
    onWaiting: () => setWaiting(true),
    onPlaying: () => setWaiting(false),
    onLoadedData: () => setWaiting(false),
    onCanPlay: () => setWaiting(false),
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
    {item.kind === 'audio' ? <audio {...playbackEvents} ref={element => { media.current = element; }} src={source} controls autoPlay onError={fail} onEnded={onEnded} className="absolute top-1/2 left-[10%] w-[80%]" /> :
      item.kind === 'video' ? <video {...playbackEvents} ref={element => { media.current = element; }} src={source} poster={item.thumbnail_url} preload="metadata" controls={!slideshow} autoPlay playsInline muted={slideshow} onError={fail} onEnded={onEnded} className="absolute inset-0 w-full h-full object-contain" /> :
      <img data-gallery-original-photo src={source} style={{WebkitTouchCallout: 'default', WebkitUserSelect: 'auto', userSelect: 'auto', contentVisibility: 'visible'}} alt={item.caption || `Shared by ${item.uploader_name?.trim() || 'A guest'}`} onError={fail} className="absolute inset-0 w-full h-full object-contain" />}
    {waiting && !failed && <div role="status" className="pointer-events-none absolute left-1/2 top-20 z-10 flex -translate-x-1/2 items-center gap-2 rounded-full bg-black/80 px-4 py-2 text-sm text-white"><Loader2 className="h-4 w-4 animate-spin" />{t('loading')}</div>}
    {failed && <div role="alert" className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-black text-white">
      <p className="max-w-sm px-4 text-center">{item.kind === 'video' ? t('mediaMobile.videoError') : t('error')}</p>{item.kind === 'video' && !item.playback_url && ['pending', 'processing'].includes(item.playback_status || '') && <p className="text-sm text-white/75">{t('mediaMobile.videoProcessing')}</p>}<button type="button" className="underline" onClick={onRetry}>{t('retry')}</button>
    </div>}
  </>;
}
