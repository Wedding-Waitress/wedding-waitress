import { useMediaDeletionPermission } from '@/hooks/useMediaDeletionPermission';
// Guest-facing browse gallery — shown in the "Gallery" tab of /gallery/:token
// Read-only grid of ALL approved photos & videos. Hidden / unapproved items are
// never returned by the gallery-live-feed edge function.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { createPortal } from 'react-dom';
import { supabase } from '@/integrations/supabase/client';
import { Loader2, X, ChevronLeft, ChevronRight, Play, Pause, Share2, Download, ImageIcon, AlertCircle, Trash2 } from 'lucide-react';
import { deleteEventMediaItems } from '@/lib/deleteEventMedia';
import { downloadSignedUrl } from '@/components/Dashboard/PhotoVideoGallery/galleryFile';
import { recordingExtension } from '@/lib/audioGuestbookFilename';
import { sharedMediaFilename, photoExtension, videoExtension } from '@/lib/sharedPhotoFilename';
import { galleryPasswordKey } from '@/components/Dashboard/PhotoVideoGallery/GalleryPasswordGate';
import type { GalleryTheme } from '@/lib/galleryTheme';
import { categoryOf, isPublicGalleryMedia } from '@/lib/mediaPrivacy';
import { orderPhotoBoothItems } from '@/lib/photoBoothSessions';
import { GuestbookMessageCardPreview } from './GuestbookMessageCardPreview';
import { GuestGalleryThumbnail } from './GuestGalleryThumbnail';
import { GuestSaveOriginal, useGuestOriginalSave } from './GuestSaveOriginal';
import { GuestGalleryMedia } from './GuestGalleryMedia';

export interface BrowseItem {
  id: string;
  kind: 'photo' | 'video' | 'audio';
  mime_type: string;
  uploader_name: string | null;
  caption: string | null;
  uploaded_at: string | null;
  signed_url: string;
  byte_size?: number;
  playback_url?: string;
  thumbnail_url?: string;
  playback_status?: string;
  storage_path?: string;
  source_category?: string | null;
  share_photo_seq?: number | null;
  share_video_seq?: number | null;
  is_photo_booth_strip?: boolean;
  photo_booth_seq?: number | null;
}

const POLL_MS = 20 * 1000;

/**
 * Reorders Photo Booth items so each capture set reads strip-first, while leaving
 * every non-booth item exactly where it already was in the list.
 */
export function orderBoothSessionsInPlace(list: BrowseItem[]): BrowseItem[] {
  const boothPositions: number[] = [];
  list.forEach((it, i) => { if (categoryOf(it) === 'photo_booth') boothPositions.push(i); });
  if (boothPositions.length === 0) return list;

  const boothItems = boothPositions.map(i => list[i]);
  const ordered = orderPhotoBoothItems(boothItems, 'newest');
  const next = [...list];
  boothPositions.forEach((pos, i) => { next[pos] = ordered[i]; });
  return next;
}

const fullNameOf = (n?: string | null) => (n?.trim() || 'A guest');

interface Props {
  token: string;
  theme: GalleryTheme;
  accent: string;
  /** Bumped by the parent after a successful upload to force an immediate refresh. */
  refreshKey?: number;
  /** Event name used for customer-friendly shared-photo download filenames. */
  eventName?: string | null;
  eventDate?: string | null;
}

export const GuestBrowseGallery: React.FC<Props> = ({ token, theme, accent, refreshKey = 0, eventName, eventDate }) => {
  const { t } = useTranslation('common');
  const [items, setItems] = useState<BrowseItem[]>([]);
  const latestItems = useRef(items);
  latestItems.current = items;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [mediaAttempt, setMediaAttempt] = useState(0);
  const openIndex = openId === null ? null : items.findIndex(item => item.id === openId);
  const feedRequest = useRef(0);
  const feedController = useRef<AbortController | null>(null);
  const lastFeedSuccess = useRef<number | null>(null);
  const mediaLinks = useRef(new Map<string, { url: string; expires: number }>());
  const [slideshow, setSlideshow] = useState(false);
  const canDelete = useMediaDeletionPermission(null, token);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const mounted = useRef(true);
  const lightboxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);

  const load = useCallback(async (showSpinner: boolean) => {
    // Only explicit refreshes can replace an in-flight request. Background polling must not interrupt it.
    if (!showSpinner && feedController.current) return;
    const request = ++feedRequest.current;
    feedController.current?.abort();
    const controller = new AbortController();
    feedController.current = controller;
    const timeout = window.setTimeout(() => controller.abort(), 15000);
    if (showSpinner && !mediaLinks.current.size) setLoading(true);
    try {
      const body: Record<string, string> = { token };
      try {
        const pw = sessionStorage.getItem(galleryPasswordKey(token));
        if (pw) body.password = pw;
      } catch { /* ignore */ }
      const { data, error: err } = await supabase.functions.invoke('gallery-live-feed', { body, signal: controller.signal });
      if (err) throw new Error(err.message);
      if ((data as any)?.error) throw new Error((data as any).error);
      const rows = (((data as any)?.items || []) as BrowseItem[]);
      if (!mounted.current || request !== feedRequest.current) return;
      // Newest memories first for browsing, with each Photo Booth session shown strip-first.

      // Polling must not restart every image/video with a fresh URL signature.
      const now = Date.now();
      lastFeedSuccess.current = now;
      const ttl = Math.max(1, Number(data?.ttl) || 600) * 1000;
      const nextLinks = new Map<string, { url: string; expires: number }>();
      const next = rows.filter(row => isPublicGalleryMedia(row) || row.source_category === 'video_wishes').map(row => {
        const previous = mediaLinks.current.get(row.id);
        const link = previous && previous.expires > now + 60000
          ? previous : { url: row.signed_url, expires: now + ttl };
        nextLinks.set(row.id, link);
        return { ...row, signed_url: link.url };
      });
      mediaLinks.current = nextLinks;
      setItems(orderBoothSessionsInPlace(next.reverse()));
      setError(null);
    } catch (e) {
      if (mounted.current && request === feedRequest.current && showSpinner && !mediaLinks.current.size) setError((e as Error).message || 'Could not load the gallery');
    } finally {
      window.clearTimeout(timeout);
      if (feedController.current === controller) feedController.current = null;
      if (mounted.current && request === feedRequest.current) setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    mediaLinks.current.clear();
    lastFeedSuccess.current = null;
    setItems([]);
    setOpenId(null);
    setSlideshow(false);
    setError(null);
    return () => { feedRequest.current++; feedController.current?.abort(); feedController.current = null; };
  }, [token]);

  useEffect(() => { load(true); }, [load, refreshKey]);

  useEffect(() => {
    const refreshIfVisible = () => {
      if (document.visibilityState !== 'hidden') void load(false);
    };
    const onVisibilityChange = () => {
      if (lastFeedSuccess.current === null || Date.now() - lastFeedSuccess.current >= POLL_MS) refreshIfVisible();
    };
    const id = window.setInterval(refreshIfVisible, POLL_MS);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [load]);

  const count = items.length;
  const countLabel = useMemo(
    () => (count === 1 ? '1 memory shared' : `${count} memories shared`),
    [count],
  );

  const openAt = (i: number) => setOpenId(items[i]?.id ?? null);
  const close = useCallback(() => { setOpenId(null); setSlideshow(false); }, []);
  const step = useCallback((dir: 1 | -1) => {
    setOpenId(prev => {
      const list = latestItems.current;
      if (prev === null || list.length === 0) return prev;
      const index = list.findIndex(item => item.id === prev);
      return list[(Math.max(0, index) + dir + list.length) % list.length].id;
    });
  }, []);

  useEffect(() => {
    if (openIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight') step(1);
      else if (e.key === 'ArrowLeft') step(-1);
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [openIndex, close, step]);

  const current = openIndex !== null ? items[openIndex] : null;
  const currentFilename = current ? (sharedMediaFilename(current as any, eventName) || current.storage_path?.split('/').pop() || ('memory-' + current.id.slice(0, 8) + ('.' + (current.kind === 'photo' ? photoExtension(current) : current.kind === 'audio' ? recordingExtension(current) : videoExtension(current))))) : '';
  const originalSaving = useGuestOriginalSave(current || null, currentFilename, !slideshow);

  useEffect(() => {
    if (openId !== null && openIndex === -1) close();
  }, [openId, openIndex, close]);

  // Auto-advancing slideshow while the lightbox is open.
  // Photos: exactly 6s. Videos: advance only when playback finishes (see onEnded).
  const canAdvance = items.length > 1;
  useEffect(() => {
    if (!slideshow || !current || !canAdvance) return;
    if (current?.kind === 'video' || current?.kind === 'audio') return;
    const id = window.setTimeout(() => step(1), 6000);
    return () => window.clearTimeout(id);
  }, [slideshow, current?.id, current?.kind, canAdvance, step]);

  // True fullscreen while the slideshow is running.
  useEffect(() => {
    const el = lightboxRef.current;
    if (!el) return;
    if (slideshow && !document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => { /* ignore */ });
    } else if (!slideshow && document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => { /* ignore */ });
    }
  }, [slideshow]);

  useEffect(() => {
    const onFsChange = () => { if (!document.fullscreenElement) setSlideshow(false); };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const shareCurrent = async () => {
    if (!current) return;
    const url = current.signed_url;
    try {
      if (current.source_category === 'guestbook_text') {
        if (navigator.share) await navigator.share({ title: eventName || 'Shared memory', text: current.caption || undefined });
        else await navigator.clipboard.writeText(current.caption || '');
        return;
      }
      if (navigator.share) {
        await navigator.share({ title: 'Shared memory', text: current.caption || undefined, url });
      } else {
        await navigator.clipboard.writeText(url);
      }
    } catch { /* cancelled */ }
  };

  const downloadCurrent = async () => {
    if (!current) return;
    if (current.source_category === 'guestbook_text') {
      const { downloadGuestbookMessagePdf } = await import('@/lib/guestbookMessagePdf');
      await downloadGuestbookMessagePdf({ name: current.uploader_name, message: current.caption || '', at: current.uploaded_at }, { name: eventName, date: eventDate });
      return;
    }
    setSlideshow(false);
    originalSaving.save();
  };

  useEffect(() => { if (!canDelete) setConfirmDelete(false); }, [canDelete]);
  const deleteCurrent = async () => {
    if (!current || !canDelete) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      // Same authoritative deletion path as the dashboard grid (DB row + storage object).
      await deleteEventMediaItems([current.id]);
      const removedId = current.id;
      setItems(prev => {
        const next = prev.filter(i => i.id !== removedId);
        setOpenId(next.length ? next[Math.min(openIndex ?? 0, next.length - 1)].id : null);
        return next;
      });
      setConfirmDelete(false);
    } catch (e) {
      setDeleteError((e as Error).message || 'Could not delete this item.');
    } finally {
      if (mounted.current) setDeleting(false);
    }
  };




  if (loading) {
    return (
      <div className="py-16 flex items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin" style={{ color: accent }} />
      </div>
    );
  }

  if (error) {
    return (
      <div className={`rounded-2xl border p-6 text-center text-sm ${theme.isDark ? 'border-white/15 bg-white/5' : 'border-[#E8E1D6] bg-white/80'} ${theme.mutedClass}`}>
        <AlertCircle className="h-6 w-6 mx-auto mb-2 text-red-500" />
        {error}
        <button type="button" onClick={() => void load(true)} className="block mx-auto mt-3 underline">{t('retry')}</button>
      </div>
    );
  }

  return (
    <div>
      <div className="text-center mb-5">
        <p className={`text-sm font-medium tracking-wide ${theme.textClass}`}>{countLabel}</p>
        <p className={`text-sm mt-1 ${theme.mutedClass}`}>Tap a photo to view it full screen</p>
      </div>

      {count === 0 ? (
        <div className={`rounded-2xl border border-dashed p-10 text-center ${theme.isDark ? 'border-white/15 bg-white/5' : 'border-[#E0D3B8] bg-white/70'}`}>
          <ImageIcon className="h-8 w-8 mx-auto mb-3" style={{ color: accent }} />
          <p className={`text-sm font-medium ${theme.textClass}`}>No memories yet</p>
          <p className={`text-xs mt-1 ${theme.mutedClass}`}>Be the first to share a photo or video.</p>
        </div>
      ) : (
        <ul className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2 sm:gap-3 p-2 sm:p-3">
          {items.map((it, i) => (
            <li key={it.id} className="min-w-0">
              <div
                role="button"
                tabIndex={0}
                onClick={() => openAt(i)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openAt(i); } }}
                className={`relative aspect-square w-full overflow-hidden rounded-xl border cursor-pointer group ${theme.isDark ? 'border-white/10 bg-white/5' : 'border-[#E8E1D6] bg-[#F6F1E9]'}`}
              >
                {openId === null && <GuestGalleryThumbnail item={it}>
                  {it.source_category === 'guestbook_text' ? <GuestbookMessageCardPreview message={{name:it.uploader_name,message:it.caption || ''}} event={{name:eventName,date:eventDate}} firstPageOnly className="h-full items-center justify-center bg-[#faf6ef]" imageClassName="block w-full h-full min-h-0 object-contain"/> : undefined}
                </GuestGalleryThumbnail>}
              </div>
            </li>
          ))}
        </ul>

      )}

      {current && createPortal(
        <div ref={lightboxRef} className="fixed inset-0 z-[100] bg-black" role="dialog" aria-modal="true">
          <GuestSaveOriginal saving={originalSaving} />
          {/* Full-bleed media */}
          {current.source_category === 'guestbook_text' ? (
            <div className="absolute inset-x-0 top-16 bottom-20 overflow-y-auto flex justify-center">
              <GuestbookMessageCardPreview message={{name:current.uploader_name,message:current.caption || ''}} event={{name:eventName,date:eventDate}} className="my-auto flex-shrink-0 w-[min(100%,calc(66.6667dvh_-_96px))]" imageClassName="block w-full h-auto" />
            </div>
          ) : <GuestGalleryMedia key={`${current.id}:${mediaAttempt}`} item={current} originalFilename={currentFilename} slideshow={slideshow}
            onEnded={() => { if (slideshow) step(1); }}
            onRetry={() => { setMediaAttempt(attempt => attempt + 1); mediaLinks.current.delete(current.id); void load(true); }} />}

          {/* Counter */}
          <span className="absolute top-3 left-4 z-20 text-white text-lg sm:text-xl font-semibold tracking-wide tabular-nums drop-shadow">
            {(openIndex ?? 0) + 1} / {items.length}
          </span>

          {/* Close */}
          <button
            type="button"
            aria-label="Close"
            onClick={close}
            className="absolute top-3 right-3 z-20 h-14 w-14 flex items-center justify-center rounded-full bg-black/40 hover:bg-black/60 text-white"
          >
            <X className="h-8 w-8" />
          </button>

          {/* Left vertical action stack */}
          <div className="absolute left-3 top-1/2 -translate-y-1/2 z-20 flex flex-col items-start gap-3">
            {[
              {
                key: 'slideshow',
                label: slideshow ? 'Pause Slideshow' : 'Play Slideshow',
                icon: slideshow ? <Pause className="h-[21px] w-[21px]" /> : <Play className="h-[21px] w-[21px]" />,
                onClick: () => setSlideshow(v => !v),
                show: true,
              },
              {
                key: 'share',
                label: 'Share',
                icon: <Share2 className="h-[21px] w-[21px]" />,
                onClick: shareCurrent,
                show: true,
              },
              {
                key: 'download',
                label: 'Download',
                icon: <Download className="h-[21px] w-[21px]" />,
                onClick: downloadCurrent,
                show: true,
              },
              {
                key: 'delete',
                label: 'Delete',
                icon: <Trash2 className="h-[21px] w-[21px]" />,
                onClick: () => { setDeleteError(null); setConfirmDelete(true); },
                show: canDelete && current.source_category !== 'guestbook_text',
              },
            ].filter(b => b.show).map(b => (
              <div key={b.key} className="relative group flex items-center">
                <button
                  type="button"
                  aria-label={b.label}
                  onClick={b.onClick}
                  className="h-12 w-12 flex items-center justify-center rounded-full bg-black/40 hover:bg-black/60 text-white"
                >
                  {b.icon}
                </button>
                <span className="pointer-events-none absolute left-full ml-2 whitespace-nowrap rounded-md border border-white bg-transparent px-2 py-1 text-xs text-white opacity-0 transition-opacity duration-150 group-hover:opacity-100">
                  {b.label}
                </span>
              </div>
            ))}
          </div>


          {items.length > 1 && (
            <div className="absolute inset-x-0 bottom-6 z-20 flex justify-center gap-5">
              <button
                type="button"
                aria-label="Previous"
                onClick={() => step(-1)}
                className="h-14 w-14 flex items-center justify-center rounded-full bg-black/40 hover:bg-black/60 text-white"
              >
                <ChevronLeft className="h-7 w-7" />
              </button>
              <button
                type="button"
                aria-label="Next"
                onClick={() => step(1)}
                className="h-14 w-14 flex items-center justify-center rounded-full bg-black/40 hover:bg-black/60 text-white"
              >
                <ChevronRight className="h-7 w-7" />
              </button>
            </div>
          )}

          {/* Caption overlay */}
          {current.source_category !== 'guestbook_text' && <div className="absolute bottom-0 inset-x-0 z-10 px-5 pb-20 sm:pb-24 pt-10 text-center text-white bg-gradient-to-t from-black/70 to-transparent pointer-events-none">
            {current.caption && <p className="text-sm mb-1.5 text-white/90">{current.caption}</p>}
            <p className="text-base">Shared by {fullNameOf(current.uploader_name)}</p>
          </div>}

          {confirmDelete && (
            <div className="absolute inset-0 z-30 bg-black/80 flex items-center justify-center p-5">
              <div className="w-full max-w-sm rounded-2xl bg-white p-5 text-center">
                <p className="text-[#1D1D1F] text-base font-medium">
                  Are you sure you want to delete this photo? This cannot be undone.
                </p>
                {deleteError && <p className="mt-3 text-sm text-red-600">{deleteError}</p>}
                <div className="mt-5 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    disabled={deleting}
                    className="lv-premium-shade flex-1 h-11 rounded-xl bg-red-600 hover:bg-red-700 text-white font-medium disabled:opacity-60"
                  >
                    NO
                  </button>
                  <button
                    type="button"
                    onClick={deleteCurrent}
                    disabled={deleting}
                    className="lv-premium-shade flex-1 h-11 rounded-xl bg-green-600 hover:bg-green-700 text-white font-medium disabled:opacity-60"
                  >
                    {deleting ? '…' : 'YES'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>,
        document.body,
      )}
    </div>
  );
};

export default GuestBrowseGallery;
