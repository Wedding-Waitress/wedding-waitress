import { useUploadNameKeyboardReveal } from '@/hooks/useUploadNameKeyboardReveal';
// Public guest upload page — /gallery/:token
import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useGuestMediaUpload } from '@/hooks/useGuestMediaUpload';
import { useGalleryGuestName, useGalleryGuestNameValidation } from '@/hooks/useGalleryGuestName';
import { useFilePicker } from '@/hooks/useFilePicker';
import { guestMediaRpcRetry } from '@/lib/guestMediaRpcRetry';
import { guestUploadCapacityCopy } from '@/i18n/guestUploadCapacityCopy';
import { Camera, Upload, Loader2, CheckCircle2, AlertCircle, AlertTriangle, X, Heart, Info, Images, BookOpen, ArrowLeft, ChevronDown } from 'lucide-react';
import { formatBytes, validateFile, ValidationResult, ValidationStage } from '@/lib/mediaValidation';
import { SeoHead } from '@/components/SEO/SeoHead';
import { formatDisplayDate } from '@/lib/utils';
import { GalleryPasswordGate, galleryPasswordKey } from '@/components/Dashboard/PhotoVideoGallery/GalleryPasswordGate';
import { resolveGalleryTheme } from '@/lib/galleryTheme';
import { resolveGalleryTitle } from '@/lib/galleryTitle';
import { GuestBrowseGallery } from '@/components/Dashboard/PhotoVideoGallery/GuestBrowseGallery';
import { GuestGuestbookTab } from '@/components/Dashboard/PhotoVideoGallery/GuestGuestbookTab';
import { GuestMediaSuccessCard } from '@/components/Dashboard/PhotoVideoGallery/GuestMediaSuccessCard';
import { GalleryFooterLogo } from '@/components/Dashboard/PhotoVideoGallery/GalleryFooterLogo';

import publicUploadStyles from './guestMediaUpload.module.css';
import uploadHeaderLogo from '@/assets/upload-header-logo.png';
import galleryHeaderLogo from '@/assets/gallery-header-logo.png';
import guestbookHeaderLogo from '@/assets/guestbook-header-logo.png';
import photoBoothHeaderLogo from '@/assets/photo-booth-header-logo.png';

// Immersive Digital Photo Booth — reused as-is, opened full screen from the Photo Booth tab.
// The dynamic import retries once before failing so a single flaky chunk request on first
// open no longer forces the guest to refresh the whole page.
import { PhotoBoothBoundary } from '@/components/Dashboard/PhotoVideoGallery/PhotoBoothBoundary';

type PhotoBoothModule = typeof import('./GuestPhotoBooth');

/** Loads the Photo Booth chunk with a few spaced retries so one flaky request never fails the tab. */
const importPhotoBooth = async (): Promise<PhotoBoothModule> => {
  let lastError: unknown;
  for (let i = 0; i < 3; i++) {
    try {
      return await import('./GuestPhotoBooth');
    } catch (e) {
      lastError = e;
      await new Promise(r => setTimeout(r, 400 * (i + 1)));
    }
  }
  throw lastError;
};

/**
 * React.lazy permanently caches a rejected import, so Retry needs a *fresh* lazy component.
 * One lazy instance is memoised per boundary attempt.
 */
const photoBoothLazyCache = new Map<number, React.LazyExoticComponent<PhotoBoothModule['GuestPhotoBooth']>>();
let photoBoothModule: Promise<PhotoBoothModule> | undefined;
const loadPhotoBooth = () => {
  photoBoothModule ??= importPhotoBooth().catch(error => {
    photoBoothModule = undefined;
    throw error;
  });
  return photoBoothModule;
};
const warmPhotoBooth = () => { void loadPhotoBooth().catch(() => {}); };
const getPhotoBoothLazy = (attempt: number) => {
  let cached = photoBoothLazyCache.get(attempt);
  if (!cached) {
    cached = React.lazy(async () => ({ default: (await loadPhotoBooth()).GuestPhotoBooth }));
    photoBoothLazyCache.set(attempt, cached);
  }
  return cached;
};

/** Default hero background used when the event has no cover image. */
const DEFAULT_HERO_BG = '/default-hero-bg.png';

/** Dark walnut / aged-leather texture used for the hero fallback and the lower page section. */
const LEATHER_STYLE: React.CSSProperties = {
  backgroundColor: '#1C1410',
  backgroundImage: [
    'radial-gradient(80% 60% at 50% 35%, rgba(104, 79, 55, 0.55) 0%, rgba(60, 43, 30, 0) 65%)',
    `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
    'repeating-linear-gradient(100deg, rgba(0,0,0,0) 0px, rgba(0,0,0,0.18) 1px, rgba(0,0,0,0) 3px, rgba(255,255,255,0.05) 5px, rgba(0,0,0,0) 8px)',
    'radial-gradient(120% 110% at 50% 50%, rgba(0,0,0,0) 35%, rgba(10, 6, 3, 0.75) 80%, rgba(0,0,0,0.92) 100%)',
    'linear-gradient(180deg, rgba(74, 54, 36, 0.35) 0%, rgba(22, 15, 10, 0.55) 60%, rgba(8, 5, 3, 0.85) 100%)',
  ].join(', '),
  backgroundBlendMode: 'normal, overlay, soft-light, normal, normal',
  backgroundSize: 'cover',
};




interface GalleryPublic {
  gallery_id: string;
  event_id: string;
  event_name: string;
  event_date: string;
  is_open: boolean;
  partner1_name: string | null;
  partner2_name: string | null;
  max_photos: number;
  max_videos: number;
  max_video_bytes: number;
  max_video_duration_sec: number;
  max_photo_bytes: number;
  allowed_photo_mimes: string[];
  allowed_video_mimes: string[];
  gallery_title: string | null;
  welcome_message: string | null;
  show_event_date: boolean;
  password_required: boolean;
  theme_color: string | null;
  background_style: 'light' | 'dark' | 'cream' | null;
  cover_image_url: string | null;
  logo_image_url: string | null;
  show_branding: boolean;
  video_guestbook_enabled?: boolean;
  guest_upload_enabled?: boolean;
  gallery_view_enabled?: boolean;
  guestbook_text_enabled?: boolean;
  photo_booth_enabled?: boolean;
}

interface GalleryUsage {
  photos_used: number;
  videos_used: number;
  bytes_used: number;
  max_photos: number;
  max_videos: number;
  max_total_bytes: number;
}

export const GuestMediaUpload: React.FC = () => {
  const { t, i18n } = useTranslation('common');
  const capacityCopy = guestUploadCapacityCopy(i18n?.resolvedLanguage || i18n?.language);
  const { token } = useParams<{ token: string }>();
  const [gallery, setGallery] = useState<GalleryPublic | null>(null);
  const [usageCheck, setUsageCheck] = useState<{ token: string; usage: GalleryUsage | null } | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [unlocked, setUnlocked] = useState(false);
  const [activeTab, setActiveTab] = useState<'upload' | 'gallery' | 'guestbook' | 'booth'>('upload');
  const activeTabRef = useRef(activeTab);
  activeTabRef.current = activeTab;
  // Tab explicitly requested via a saved direct link (?tab=…), used to explain disabled features.
  const [requestedTab, setRequestedTab] = useState<'upload' | 'gallery' | 'guestbook' | 'booth' | null>(null);
  // Gallery refresh trigger for the browse tab.
  const [galleryRefresh, setGalleryRefresh] = useState(0);

  const [items, setItems] = useState<ValidationResult[]>([]);
  const [stages, setStages] = useState<Record<number, ValidationStage>>({});
  const [validating, setValidating] = useState(false);
  const { awaitingPicker, openPicker: launchPicker, finishPicker } = useFilePicker();
  const [pickerHint, setPickerHint] = useState<string | null>(null);
  const {name, setName, rememberedName, rememberName} = useGalleryGuestName(token);
  const {nameRef, nameRequired, validateName, onNameBlur, onNameFocus} = useGalleryGuestNameValidation(name, rememberName);
  const nameSectionRef = useRef<HTMLDivElement>(null);
  useUploadNameKeyboardReveal(nameRequired, nameSectionRef, nameRef);
  const [showThanks, setShowThanks] = useState(false);
  const [thanksSummary, setThanksSummary] = useState<{ success: number; failures: { name: string; reason: string }[] } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const { uploadFiles, progress, uploading, reset } = useGuestMediaUpload();


  // Photo Booth code warms only through intent on its enabled tab.

  useEffect(() => {
    if (!token) return;
    try {
      if (sessionStorage.getItem(galleryPasswordKey(token))) setUnlocked(true);
      // ?tab=gallery / ?tab=guestbook always wins; otherwise default to Upload.
      const urlTab = new URLSearchParams(window.location.search).get('tab');
      if (urlTab === 'gallery' || urlTab === 'guestbook' || urlTab === 'upload' || urlTab === 'booth') {
        setRequestedTab(urlTab);
        setActiveTab(urlTab);
      } else if (sessionStorage.getItem(`gallery-has-uploaded:${token}`)) {
        setActiveTab('gallery');
      }
    } catch {}
  }, [token]);


  useEffect(() => {
    if (!token || loading) return;
    try {
      const url = new URL(window.location.href);
      if (!url.pathname.endsWith('/gallery/' + encodeURIComponent(token))) return;
      if (url.searchParams.get('tab') === activeTab) return;
      url.searchParams.set('tab', activeTab);
      window.history.replaceState(window.history.state, '', url);
    } catch { /* Restricted history access must not interrupt sharing. */ }
  }, [token, loading, activeTab]);

  useEffect(() => {
    if (!token) { setNotFound(true); setLoading(false); return; }
    let cancelled = false;
    setLoading(true);
    setLoadError(false);
    setNotFound(false);
    (async () => {
      try {
        const { data, error } = await guestMediaRpcRetry<any>(() => (supabase as any).rpc('get_event_media_gallery_public', { _token: token }));
        if (cancelled) return;
        if (error) throw error;
        const row = Array.isArray(data) ? data[0] : data;
        if (!row) setNotFound(true);
        else setGallery(row as GalleryPublic);
      } catch {
        if (!cancelled) setLoadError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [token, loadAttempt]);

  const uploadOn = !!gallery && gallery.guest_upload_enabled !== false;
  const galleryOn = !!gallery && gallery.gallery_view_enabled !== false;
  const boothOn = !!gallery?.photo_booth_enabled;
  const guestbookOn = !!gallery?.guestbook_text_enabled || !!gallery?.video_guestbook_enabled;
  const activeFeatureOn = { upload: uploadOn, gallery: galleryOn, booth: boothOn, guestbook: guestbookOn }[activeTab];
  const uploadVisible = uploadOn && (activeTab === 'upload' || !activeFeatureOn);
  const canCheckUsage = !!token && !loading && !loadError && !notFound && !!gallery?.is_open &&
    (!gallery.password_required || unlocked) && uploadVisible;
  const completedUploads = uploading ? 0 : progress.filter(p => p.status === 'done').length;

  // Capacity affects Upload only. A slow count never delays the guest page or other tabs.
  // If it is unavailable, the server still enforces every quota when registering an upload.
  useEffect(() => {
    if (!token || !canCheckUsage) return;
    let cancelled = false;
    const finish = (usage: GalleryUsage | null) => {
      if (cancelled) return;
      setUsageCheck(previous => !usage && previous?.token === token ? previous : { token, usage });
    };
    const timeout = window.setTimeout(() => finish(null), 5000);
    (async () => {
      try {
        const { data, error } = await (supabase as any).rpc('get_event_media_gallery_usage_public', { _token: token });
        finish(error ? null : (Array.isArray(data) ? data[0] : data) ?? null);
      } catch { finish(null); }
      finally { window.clearTimeout(timeout); }
    })();
    return () => { cancelled = true; window.clearTimeout(timeout); };
  }, [token, canCheckUsage, completedUploads]);

  const usage = usageCheck?.token === token ? usageCheck?.usage : null;
  const checkingUsage = canCheckUsage && usageCheck?.token !== token;
  const photosFull = !!usage && usage.photos_used >= usage.max_photos;
  const videosFull = !!usage && usage.videos_used >= usage.max_videos;
  const storageFull = !!usage && usage.bytes_used >= usage.max_total_bytes;
  const allFull = storageFull || (photosFull && videosFull);
  const blockedByCapacity = (item: ValidationResult) => {
    if (!item.ok) return undefined;
    const prior = progress.find(entry => entry.file === item.file);
    // Already attempted files may have reserved a slot. Their retry must be handled by the server.
    if (prior?.status === 'done' || (prior?.status === 'error' && prior.timings)) return undefined;
    if (storageFull) return capacityCopy.storageLimit;
    if (item.kind === 'photo' && photosFull) return capacityCopy.photoLimit;
    if (item.kind === 'video' && videosFull) return capacityCopy.videoLimit;
    return undefined;
  };

  const openPicker = useCallback(() => {
    setPickerHint(null);
    launchPicker(fileInput.current);
  }, [launchPicker]);

  const onFiles = useCallback(async (picked: FileList | null) => {
    finishPicker();
    if (!gallery || checkingUsage || allFull || uploading || validating) return;
    if (!picked || picked.length === 0) {
      setPickerHint(null);
      return;
    }
    setPickerHint(null);
    setValidating(true);
    const arr = Array.from(picked);
    const startIndex = items.length;
    // Insert placeholders immediately so the user sees activity.
    const placeholders: ValidationResult[] = arr.map(f => ({
      file: f, fileName: f.name, kind: null, mime: f.type || '',
      mimeInferred: !f.type, size: f.size, duration: null,
      durationUnknown: false, ok: true,
    }));
    setItems(prev => [...prev, ...placeholders]);
    setStages(prev => {
      const next = { ...prev };
      arr.forEach((_, i) => { next[startIndex + i] = 'preparing'; });
      return next;
    });

    // Prepare two files at a time so a slow metadata read does not hold up
    // every following file. Keep original queue positions and all validation.
    let nextValidation = 0;
    const prepareFiles = async () => {
      while (nextValidation < arr.length) {
        const i = nextValidation++;
        const idx = startIndex + i;
        let result: ValidationResult;
        try {
          result = await validateFile(arr[i], gallery, (s) => {
            setStages(prev => ({ ...prev, [idx]: s }));
          });
        } catch {
          result = {
            file: arr[i], fileName: arr[i].name, kind: null, mime: arr[i].type || '',
            mimeInferred: !arr[i].type, size: arr[i].size, duration: null,
            durationUnknown: false, ok: false,
            reason: 'file_unreadable', reasonText: 'Photo or video could not be loaded from device/iCloud',
          };
        }
        setItems(prev => prev.map(it => it.file === arr[i] ? result : it));
        setStages(prev => ({ ...prev, [idx]: 'ready' }));
      }
    };
    await Promise.all([prepareFiles(), prepareFiles()]);
    setValidating(false);
    if (fileInput.current) fileInput.current.value = '';
  }, [gallery, items.length, finishPicker, checkingUsage, allFull, uploading, validating]);

  const removeItem = (i: number) => {
    if (validating || uploading) return;
    setItems(prev => prev.filter((_, idx) => idx !== i));
    setStages(prev => Object.fromEntries(Object.entries(prev)
      .filter(([idx]) => Number(idx) !== i)
      .map(([idx, stage]) => [Number(idx) > i ? Number(idx) - 1 : Number(idx), stage])));
  };

  const onSubmit = async () => {
    if (!gallery || !token || checkingUsage || uploading || validating) return;
    const ready = items.map(item => {
      const reasonText = blockedByCapacity(item);
      return reasonText ? { ...item, ok: false, reasonText } : item;
    });
    if (!ready.some(item => item.ok) || !validateName()) return;
    await uploadFiles(ready, {
      token,
      uploaderName: name.trim(),
      caption: '',
      guestbookMessage: '',
      album: 'Other',
      limits: gallery,
    });
  };

  useEffect(() => {
    if (!uploading && progress.length > 0 && progress.every(p => p.status === 'done' || p.status === 'error' || p.status === 'skipped')) {
      const anySuccess = progress.some(p => p.status === 'done');
      if (anySuccess) {
        const success = progress.filter(p => p.status === 'done').length;
        const failures = progress
          .filter(p => p.status === 'error' || p.status === 'skipped')
          .map(p => ({ name: p.fileName, reason: p.error || 'Could not be uploaded' }));
        setThanksSummary({ success, failures });
        // A background upload must not dismiss browsing, recordings or a camera session.
        if (activeTabRef.current === 'upload') {
          setShowThanks(true);
          setActiveTab('gallery');
        }
        setGalleryRefresh(n => n + 1);
        try { if (token) sessionStorage.setItem(`gallery-has-uploaded:${token}`, '1'); } catch {}

      }
    }
  }, [uploading, progress, token]);

  const handleShareMore = () => {
    setActiveTab('upload');
    setShowThanks(false);

    setThanksSummary(null);
    setItems([]);
    setStages({});
    reset();
  };

  const returnToStart = () => { handleShareMore(); window.scrollTo({top: 0, behavior: 'smooth'}); };
  const handleBackToStart = returnToStart;
  const handleGuestbookReturnToApp = returnToStart;


  const theme = resolveGalleryTheme(gallery);
  const accent = theme.themeColor;
  // Lower page section always sits on the dark leather texture -> force light text.
  const lowerTheme = { ...theme, isDark: true, textClass: 'text-white', mutedClass: 'text-white', borderClass: 'border-white/15' };


  if (loading) {
    return <div className={`min-h-screen flex items-center justify-center ${theme.bgClass}`} style={theme.pageStyle}><Loader2 className="animate-spin h-8 w-8" style={{ color: accent }} /></div>;
  }

  if (loadError) {
    return <div className={`min-h-screen flex flex-col gap-4 items-center justify-center ${theme.bgClass}`} style={theme.pageStyle}>
      <p role="alert">{t('error')}</p>
      <Button type="button" onClick={() => setLoadAttempt(attempt => attempt + 1)}>{t('retry')}</Button>
    </div>;
  }
  if (notFound || !gallery) {
    return (
      <div className={`min-h-screen flex items-center justify-center px-4 ${theme.bgClass}`} style={theme.pageStyle}>
        <Card className={`p-8 max-w-md text-center ${theme.surfaceClass} ${theme.textClass}`}>
          <AlertCircle className="h-12 w-12 mx-auto mb-4 text-red-500" />
          <h1 className="text-xl font-semibold mb-2">Gallery link not found</h1>
          <p className={`text-sm ${theme.mutedClass}`}>This upload link is invalid or has been closed by the host.</p>
        </Card>
      </div>
    );
  }
  if (gallery.password_required && !unlocked && token) {
    return (
      <GalleryPasswordGate
        token={token}
        title={`${gallery.event_name} — password required`}
        onVerified={() => setUnlocked(true)}
        theme={theme}
      />
    );
  }
  if (!gallery.is_open) {
    return (
      <div className={`min-h-screen flex items-center justify-center px-4 ${theme.bgClass}`} style={theme.pageStyle}>
        <Card className={`p-8 max-w-md text-center ${theme.surfaceClass} ${theme.textClass}`}>
          <Camera className="h-12 w-12 mx-auto mb-4" style={{ color: accent }} />
          <h1 className="text-xl font-semibold mb-2">{gallery.event_name}</h1>
          <p className={`text-sm ${theme.mutedClass}`}>The host has closed uploads for this gallery.</p>
        </Card>
      </div>
    );
  }

  const displayTitle = resolveGalleryTitle(gallery);
  // Couple names must always follow the current event. Prefer the event/gallery title
  // (e.g. "Jason & Linda's Wedding" -> "Jason & Linda"), fall back to stored partner names.
  const titleCouple = (() => {
    const t = (gallery.event_name || displayTitle || '').trim();
    if (!t) return '';
    const stripped = t.replace(/[''`]s\s+.*$/i, '').trim();
    return stripped.includes('&') || stripped.toLowerCase().includes(' and ') ? stripped : '';
  })();
  const couple = titleCouple || [gallery.partner1_name, gallery.partner2_name].filter(Boolean).join(' & ');

  const displayWelcome = gallery.welcome_message?.trim() || 'Share your favourite photos and videos from today.';
  const showDate = gallery.show_event_date !== false && !!gallery.event_date;

  if (showThanks) {
    const summary = thanksSummary ?? { success: 0, failures: [] };
    const { success, failures } = summary;
    const firstName = name.trim().split(/\s+/)[0];
    const greeting = firstName ? `Thank you, ${firstName}!` : 'Thank you!';
    const mediaWord = (n: number) => (n === 1 ? 'photo or video' : 'photos or videos');
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-10 overflow-x-hidden" style={LEATHER_STYLE}>
        <SeoHead title={`${gallery.event_name} — Thank you for sharing`} description="Your memories have been shared with the couple." />
        <GuestMediaSuccessCard theme={theme} greeting={greeting}>
          <p className={`text-base mt-3 leading-relaxed ${publicUploadStyles.successCopy}`}>
            {success > 0
              ? <>You just shared <span className={`font-medium ${publicUploadStyles.successEmphasis}`}>{success} {mediaWord(success)}</span> with {couple || 'the couple'}. These memories mean the world. 💛</>
              : <>Your message has been received by {couple || 'the couple'}.</>}
          </p>

          {success > 0 && (
            <div className={`mt-5 rounded-xl border-2 p-3.5 flex items-center justify-center gap-2 text-sm ${publicUploadStyles.successStatus}`}>
              <CheckCircle2 className={`h-4 w-4 ${publicUploadStyles.statusSuccess}`} />
              <span><span className="font-semibold">{success}</span> {mediaWord(success)} uploaded successfully</span>
            </div>
          )}

          {failures.length > 0 && (
            <div className={`mt-3 rounded-xl border p-3.5 text-left ${publicUploadStyles.failureNotice}`}>
              <div className="flex items-center gap-2 text-sm font-medium">
                <AlertTriangle className="h-4 w-4" />
                {failures.length} {mediaWord(failures.length)} couldn't be shared
              </div>
              <ul className="mt-2 space-y-1.5 max-h-40 overflow-y-auto">
                {failures.map((f, i) => (
                  <li key={i} className="text-xs text-[#ffd7d3]">
                    <div className="font-medium truncate" title={f.name}>{f.name}</div>
                    <div className="text-[#f0bab4]">{f.reason}</div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-6 space-y-2.5">
            {progress.some((p, i) => p.status === 'error' && items[i]?.ok) && (
              <Button
                type="button"
                disabled={uploading}
                className={`w-full h-12 text-base font-semibold rounded-xl px-3 ${publicUploadStyles.successPrimaryAction}`}
                onClick={onSubmit}
              >
                {uploading ? t('loading') : t('retry')}
              </Button>
            )}
            <Button
              className={`w-full h-12 text-base font-semibold rounded-xl px-3 ${publicUploadStyles.successPrimaryAction}`}
              onClick={handleShareMore}
            >
              <Camera className="h-4 w-4 mr-2" />
              Share More Photos or Videos
            </Button>
            <Button
              type="button"
              variant="outline"
              className={`w-full h-12 text-base ${publicUploadStyles.successSecondaryAction}`}

              onClick={handleBackToStart}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to start
            </Button>
          </div>

          <p className={`mt-5 text-xs italic ${publicUploadStyles.successLove}`}>
            With love from {couple || displayTitle} 🤍
          </p>
          {theme.showBranding && <GalleryFooterLogo className={`mt-3 ${publicUploadStyles.successLogo}`} tone="brown" />}
        </GuestMediaSuccessCard>
      </div>
    );
  }


  const validCount = items.filter(item => item.ok && !blockedByCapacity(item)).length;

  const heroBg = theme.coverImageUrl;
  const heroBackdrop = heroBg || DEFAULT_HERO_BG;
  return (
    <div className={`min-h-screen overflow-x-hidden ${theme.bgClass} ${theme.textClass}`} style={theme.pageStyle}>
      <SeoHead title={`${gallery.event_name} — Share your photos & videos`} description="Upload photos and short videos to the wedding gallery." />

      {/* ---------- HERO ---------- */}
      <header className="relative flex flex-col items-center justify-center px-4 pt-5 pb-3 text-center overflow-hidden">
        <div
          className={`absolute inset-0 bg-center bg-cover ${heroBg ? 'scale-110 blur-[18px]' : ''}`}
          style={{ backgroundImage: `url(${heroBackdrop})` }}
          aria-hidden="true"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/60 to-black/80" aria-hidden="true" />


        <div className="relative z-10 w-full max-w-xl mx-auto flex flex-col items-center">
          {/* Circular event avatar */}
          <div
            className={[
              publicUploadStyles.headerArtwork,
              (activeTab !== 'upload' && activeTab !== 'gallery' && activeTab !== 'guestbook' && activeTab !== 'booth') ? "border-[3px] shadow-2xl bg-white/10 backdrop-blur-sm" : ""
            ].join(' ')}
            style={(activeTab !== 'upload' && activeTab !== 'gallery' && activeTab !== 'guestbook' && activeTab !== 'booth') ? { borderColor: accent } : undefined}
          >
            {activeTab === 'guestbook' ? (
              <img
                src={guestbookHeaderLogo}
                alt="Please Sign Our Guest Book"
                className="w-full h-full object-contain object-center block"
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                  objectPosition: 'center',
                  display: 'block',
                }}
              />
            ) : activeTab === 'booth' ? (
              <img
                src={photoBoothHeaderLogo}
                alt="Photo Booth"
                className="w-full h-full object-contain object-center block"
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                  objectPosition: 'center',
                  display: 'block',
                }}
              />
            ) : heroBg ? (
              <img src={heroBg} alt="" className="w-full h-full object-cover" />
            ) : activeTab === 'upload' ? (
              <img
                src={uploadHeaderLogo}
                alt="Create and Share the Memories"
                className="w-full h-full object-contain object-center block"
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                  objectPosition: 'center',
                  display: 'block',
                }}
              />
            ) : activeTab === 'gallery' ? (
              <img
                src={galleryHeaderLogo}
                alt="See Tonight Through Your Guests' Eyes"
                className="w-full h-full object-contain object-center block"
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                  objectPosition: 'center',
                  display: 'block',
                }}
              />
            ) : theme.logoImageUrl ? (
              <img src={theme.logoImageUrl} alt="" className="w-full h-full object-contain p-3" />
            ) : (
              <img src={DEFAULT_HERO_BG} alt="" className="w-full h-full object-cover" />
            )}
          </div>



          <h1 className="mt-3 text-2xl sm:text-3xl font-semibold leading-[1.1] tracking-tight text-white">
            {displayTitle}
          </h1>

          {showDate && (
            <span
              className="mt-2 inline-block text-[11px] uppercase tracking-[0.22em] text-white/85"
            >
              {(() => {
                const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(gallery.event_date) ? gallery.event_date + 'T12:00:00' : gallery.event_date);
                return isNaN(d.getTime())
                  ? formatDisplayDate(gallery.event_date)
                  : `${d.getDate()} ${d.toLocaleString('en-GB', { month: 'long' })} ${d.getFullYear()}`;
              })()}
            </span>
          )}

        </div>

      </header>

      {/* ---------- TABS + CONTENT ---------- */}
      <div id="gallery-explore" className="px-4 pt-1 pb-6 scroll-mt-4" style={{ backgroundColor: '#000000' }}>
      {(() => {
        type TabKey = 'upload' | 'gallery' | 'booth' | 'guestbook';
        const tabs = ([
          uploadOn ? 'upload' : null,
          galleryOn ? 'gallery' : null,
          guestbookOn ? 'guestbook' : null,
          boothOn ? 'booth' : null,
        ].filter(Boolean)) as TabKey[];
        const labels: Record<TabKey, string> = {
          upload: 'Upload',
          gallery: 'Gallery',
          booth: 'Photo Booth',
          guestbook: 'Guestbook',
        };

        const current = ((tabs as string[]).includes(activeTab) ? activeTab : (tabs[0] ?? null)) as TabKey | null;
        if (!current) {
          return (
            <div className="max-w-md mx-auto py-20 text-center">
              <div className="rounded-2xl border border-white/20 bg-white/[0.06] px-6 py-10 backdrop-blur-sm">
                <Heart className="h-10 w-10 mx-auto mb-4" style={{ color: accent }} />
                <h2 className="text-xl font-semibold text-white">This event experience is currently unavailable</h2>
                <p className="mt-2 text-sm text-white/70 leading-relaxed">
                  The hosts have turned off guest features for now. Please check back a little later.
                </p>
              </div>
            </div>
          );
        }
        const unavailableRequest = requestedTab && !(tabs as string[]).includes(requestedTab)
          ? requestedTab === 'upload' ? 'Uploading photos and videos is'
            : requestedTab === 'gallery' ? 'The guest gallery is'
            : requestedTab === 'booth' ? 'The Digital Photo Booth is'
            : 'The guestbook is'
          : null;
        return (
      <div className={`${current === 'upload' ? 'max-w-md' : 'max-w-5xl'} mx-auto`}>
        {unavailableRequest && (
          <div className="mb-6 rounded-xl border border-white/25 bg-white/10 px-4 py-3 text-center">
            <p className="text-sm text-white break-words">{unavailableRequest} currently unavailable for this event.</p>
          </div>
        )}
        {tabs.length > 1 && (
        <div className={`mb-6 flex flex-nowrap w-full gap-1 rounded-full p-1 overflow-hidden ${publicUploadStyles.navigationShell}`} data-public-upload-navigation>

          {tabs.map(tab => {
            const active = current === tab;
            const TabIcon = tab === 'upload' ? Upload : tab === 'gallery' ? Images : tab === 'guestbook' ? BookOpen : Camera;
            const cls = `flex-1 basis-0 min-w-0 min-h-[56px] py-2 flex flex-col items-center justify-center gap-1 text-center rounded-full font-medium px-1 sm:px-3 text-[11px] sm:text-sm whitespace-nowrap leading-none ${publicUploadStyles.navigationTab} ${active ? publicUploadStyles.navigationTabActive : publicUploadStyles.navigationTabInactive}`;
            return (
              <button
                key={tab}
                type="button"
                onPointerEnter={tab === 'booth' ? warmPhotoBooth : undefined}
                onPointerDown={tab === 'booth' ? warmPhotoBooth : undefined}
                onFocus={tab === 'booth' ? warmPhotoBooth : undefined}
                onClick={() => setActiveTab(tab)}
                className={cls}
                aria-current={active ? 'page' : undefined}
              >
                <TabIcon className="h-[21px] w-[21px] shrink-0" strokeWidth={2} aria-hidden="true" />
                <span className="truncate">{labels[tab]}</span>
              </button>
            );
          })}
        </div>
        )}

        <div id="guest-tab-section" className="scroll-mt-24" />




        {current === 'gallery' && token && (
          <GuestBrowseGallery token={token} theme={lowerTheme} accent={accent} refreshKey={galleryRefresh} eventName={gallery.event_name} eventDate={gallery.event_date} />
        )}

        {current === 'booth' && token && (
          <PhotoBoothBoundary accent={accent}>
            {(attempt) => {
              const LazyPhotoBooth = getPhotoBoothLazy(attempt);
              return <LazyPhotoBooth tokenProp={token} embedded onSaved={() => setGalleryRefresh(n => n + 1)} />;
            }}
          </PhotoBoothBoundary>
        )}


        {token && guestbookOn && (
          <div hidden={current !== 'guestbook'}><GuestGuestbookTab active={current === 'guestbook'} successStyle={LEATHER_STYLE} token={token} theme={lowerTheme} accent={accent} refreshKey={galleryRefresh} onBackToApp={handleGuestbookReturnToApp} /></div>
        )}



        {current === 'upload' && (
        <section className={`p-4 sm:p-5 space-y-4 rounded-2xl ${publicUploadStyles.uploadPanel}`} data-public-upload-surface="form">


          {(() => {
            const anyFull = photosFull || videosFull || storageFull;
            const fullParts: string[] = [];
            if (photosFull) fullParts.push('photos');
            if (videosFull) fullParts.push('videos');
            if (storageFull) fullParts.push('storage');
            return (
          <div className="space-y-3">
            <Label className={`text-lg font-bold block ${publicUploadStyles.sectionHeading}`}>Upload Photos and Videos</Label>

            {anyFull && (
              <div className={`mb-4 flex items-start gap-2 rounded-xl border p-4 text-sm ${publicUploadStyles.capacityNotice}`}>
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                <div>
                  <div className="font-medium">{allFull ? 'The gallery is full' : photosFull ? capacityCopy.photoLimit : capacityCopy.videoLimit}</div>
                  <div className="text-xs mt-0.5">
                    {allFull ? <>The {fullParts.join(' and ')} limit has been reached. Please check back later — the hosts may make more room soon. Thanks for wanting to share!</>
                      : photosFull ? capacityCopy.videosAvailable : capacityCopy.photosAvailable}
                  </div>
                </div>
              </div>
            )}

            <input
              ref={fileInput}
              type="file"
              multiple
              accept={[
                ...(photosFull ? [] : gallery.allowed_photo_mimes),
                ...(videosFull ? [] : [...gallery.allowed_video_mimes, '.mov', '.mp4', '.m4v']),
              ].join(',')}
              disabled={checkingUsage || uploading || validating || allFull}
              className="hidden"
              onChange={e => onFiles(e.target.files)}
            />
            <Button
              type="button"
              className={`w-full h-14 text-base font-semibold rounded-xl px-3 ${publicUploadStyles.secondaryAction}`}
              onClick={openPicker}
              disabled={checkingUsage || uploading || validating || awaitingPicker || allFull}
            >
              {awaitingPicker
                ? <><Loader2 className="animate-spin h-5 w-5 mr-2" /> Waiting for picker…</>
                : validating
                  ? <><Loader2 className="animate-spin h-5 w-5 mr-2" /> Preparing selected media…</>
                  : checkingUsage
                    ? <><Loader2 className="animate-spin h-5 w-5 mr-2" /> {t('loading')}</>
                    : allFull
                    ? <><AlertCircle className="h-5 w-5 mr-2" /> Gallery full</>
                    : <><Upload className={publicUploadStyles.actionIcon} /> Choose Photos or Videos</>}
            </Button>

            <p className={`text-xs leading-relaxed ${publicUploadStyles.secondaryText}`}>
              {t('mediaMobile.photoLimits', {bytes: formatBytes(gallery.max_photo_bytes), formats: gallery.allowed_photo_mimes.map(type => type.split('/')[1].toUpperCase()).join(', ')})}<br />
              {t('mediaMobile.videoLimits', {bytes: formatBytes(gallery.max_video_bytes), minutes: gallery.max_video_duration_sec / 60, formats: gallery.allowed_video_mimes.map(type => type.split('/')[1].toUpperCase()).join(', ')})}
            </p>

            {(awaitingPicker || validating) && (
              <div className={`mt-2 text-sm flex items-center gap-1.5 ${publicUploadStyles.secondaryText}`}>
                <Loader2 className="animate-spin h-3.5 w-3.5" />
                {awaitingPicker ? 'Waiting for your selection…' : 'Preparing selected media…'}
              </div>
            )}

            {pickerHint && (
              <div className={`mt-2 text-sm border rounded-lg p-3 flex items-start gap-2 ${publicUploadStyles.pickerNotice}`}>
                <Info className="h-4 w-4 mt-0.5 flex-shrink-0" />
                <span>{pickerHint}</span>
              </div>
            )}

            {items.length > 0 && (
              <ul className="mt-4 space-y-2.5">
                {items.map((it, i) => {
                  const p = progress.some(entry => entry.file) ? progress.find(entry => entry.file === it.file) : progress[i];
                  const status = p?.status;
                  const stage = stages[i];
                  const capacityError = blockedByCapacity(it);
                  const errMsg = p?.error || it.reasonText || capacityError;
                  const isVideo = it.kind === 'video' || /\.(mov|mp4|m4v|qt)$/i.test(it.fileName);
                  const stillValidating = stage && stage !== 'ready';
                  const durationText =
                    it.kind === 'video'
                      ? (it.durationUnknown ? 'duration unknown' : `${it.duration ?? '?'}s`)
                      : null;
                  return (
                    <li key={i} className={`text-sm border rounded-xl p-3 ${publicUploadStyles.fileCard}`}>
                      <div className="flex justify-between items-start gap-2">
                        <div className="flex-1 min-w-0">
                          <div className={`font-medium truncate ${publicUploadStyles.fileName}`} title={it.fileName}>{it.fileName}</div>
                          <div className={`text-[11px] mt-0.5 leading-snug ${publicUploadStyles.metadata}`}>
                            {it.mime || 'unknown type'}{it.mimeInferred && it.mime ? ' (inferred)' : ''} • {formatBytes(it.size)}
                            {durationText ? ` • ${durationText}` : ''}
                          </div>
                        </div>
                        {!uploading && !validating && status !== 'done' && !stillValidating && (
                          <button
                            type="button"
                            aria-label={`Remove ${it.fileName}`}
                            onClick={() => removeItem(i)}
                            className={`p-1 -m-1 ${publicUploadStyles.removeControl}`}
                          >
                            <X className="h-4 w-4" />
                          </button>
                        )}
                      </div>

                      {/* Validation / progress badge */}
                      <div className="mt-1.5">
                        {stillValidating ? (
                          <span className={`text-xs flex items-center gap-1 ${publicUploadStyles.statusPreparing}`}>
                            <Loader2 className="h-3 w-3 animate-spin" />
                            {isVideo
                              ? (stage === 'preparing' ? 'Preparing media…' : 'Checking video…')
                              : 'Preparing media…'}
                          </span>
                        ) : !it.ok ? (
                          <span className={`text-xs flex items-center gap-1 ${publicUploadStyles.statusError}`}>
                            <AlertCircle className="h-3 w-3" /> {it.reasonText}
                          </span>
                        ) : capacityError || status === 'error' ? (
                          <span className={`text-xs flex items-center gap-1 ${publicUploadStyles.statusError}`}>
                            <AlertCircle className="h-3 w-3" /> {errMsg}
                          </span>
                        ) : status === 'done' ? (
                          <span className={`text-xs flex items-center gap-1 ${publicUploadStyles.statusSuccess}`}>
                            <CheckCircle2 className="h-3 w-3" /> Uploaded
                          </span>
                        ) : status === 'uploading' ? (
                          <div>
                            <div className={`text-[11px] mb-1 ${publicUploadStyles.progressLabel}`}>{p?.phase === 'finalizing' ? t('loading') : <>Uploading {p?.percent ?? 0}%</>}</div>
                            <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                              <div className={`h-full ${publicUploadStyles.progressFill}`} role="progressbar" aria-label={`Uploading ${it.fileName}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={p?.percent ?? 0} style={{ width: `${p?.percent ?? 0}%` }} />
                            </div>
                          </div>
                        ) : it.durationUnknown ? (
                          <span className={`text-xs flex items-center gap-1 ${publicUploadStyles.statusWarning}`}>
                            <AlertTriangle className="h-3 w-3" /> Duration unknown — will still upload
                          </span>
                        ) : (
                          <span className={`text-xs flex items-center gap-1 ${publicUploadStyles.statusSuccess}`}>
                            <CheckCircle2 className="h-3 w-3" /> Ready to upload
                          </span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
            );
          })()}


          {!rememberedName && <div ref={nameSectionRef} className={`space-y-3 ${nameRequired ? publicUploadStyles.guestNameWarning : ''}`}>
            <Label htmlFor="g-name" className={`block ${publicUploadStyles.sectionHeading}`}>{t('photoBoothSession.nameLabel')} <span className={publicUploadStyles.requiredMark} aria-hidden="true">*</span></Label>
            <Input id="g-name" ref={nameRef} onBlur={onNameBlur} onFocus={onNameFocus} onKeyDown={event => { if(event.key === 'Enter' && !event.nativeEvent.isComposing) event.currentTarget.blur(); }} required aria-required="true" aria-invalid={nameRequired || undefined} className={`h-14 text-base mt-1 rounded-xl px-4 ${publicUploadStyles.field} ${nameRequired ? publicUploadStyles.photoBoothNameRequired : ''}`} value={name} onChange={event => setName(event.target.value)} placeholder="Enter your full name" />
          </div>}

          <div className="pt-1">
            <Button
              className={`w-full h-14 text-base font-semibold rounded-xl px-3 leading-tight ${publicUploadStyles.primaryAction}`}
              disabled={checkingUsage || uploading || validating || validCount === 0}
              onClick={onSubmit}
            >
              {uploading
                ? (<><Loader2 className="animate-spin h-5 w-5 mr-2" /> Uploading…</>)
                : validCount === 0
                  ? 'Share Photos or Videos'
                  : validCount === 1
                    ? 'Share 1 Photo or Video'
                    : `Share ${validCount} Photos or Videos`}
            </Button>

            {!uploading && !validating && (
              <div className={`mt-3 text-sm text-center min-h-[1.25rem] ${publicUploadStyles.helperText}`}>
                {name.trim() && validCount === 0 && items.length > 0
                    ? 'Remove invalid media or choose new photos or videos to share'
                    : name.trim() && items.length === 0
                      ? 'Choose at least one photo or video to share'
                      : ''}
              </div>
            )}
          </div>
        </section>
        )}

        {theme.showBranding && <GalleryFooterLogo enlarged className="mt-6" />}

      </div>
        );
      })()}
      </div>

    </div>
  );
};

export default GuestMediaUpload;
