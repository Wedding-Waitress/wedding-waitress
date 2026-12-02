// Public guest Photo Booth page — /gallery-photobooth/:token
// Four distinct captures composed into the existing duplicated wedding strip.
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Camera, Loader2, AlertCircle, RotateCcw, X, Heart, RefreshCw, Download } from 'lucide-react';
import { SeoHead } from '@/components/SEO/SeoHead';
import { safeEventName } from '@/lib/sharedPhotoFilename';
import { GalleryPasswordGate, galleryPasswordKey } from '@/components/Dashboard/PhotoVideoGallery/GalleryPasswordGate';
import { resolveGalleryTheme } from '@/lib/galleryTheme';
import { resolveGalleryTitle } from '@/lib/galleryTitle';
import { usePhotoBoothCameraFocus } from '@/hooks/usePhotoBoothCameraFocus';
import { usePhotoBoothUpload } from '@/hooks/usePhotoBoothUpload';
import { GalleryFooterLogo } from '@/components/Dashboard/PhotoVideoGallery/GalleryFooterLogo';
import publicUploadStyles from './guestMediaUpload.module.css';
import {
  
  composeStripBlob,
  formatEventDate,
  PB_STRIP_COUNT,
  type ComposeOpts,
  type PersistedPhotoBoothStripStyle,
} from '@/lib/photoBoothTemplate';
import { resolvePhotoBoothTemplateSelection } from '@/lib/photoBoothBackgroundTemplates';

const STRIP_COUNT = PB_STRIP_COUNT;
import photoBoothBgAsset from '@/assets/photo-booth-bg.png.asset.json';

const PHOTO_BOOTH_BG = photoBoothBgAsset.url;
const COUNTDOWN_SECONDS = 8;

export interface GalleryPublic {
  gallery_id: string;
  event_id: string;
  event_name: string;
  event_date: string;
  is_open: boolean;
  partner1_name: string | null;
  partner2_name: string | null;
  password_required: boolean;
  theme_color: string | null;
  background_style: 'light' | 'dark' | 'cream' | null;
  cover_image_url: string | null;
  logo_image_url: string | null;
  show_branding: boolean;
  photo_booth_enabled: boolean;
  photo_booth_mode: 'single' | 'strip' | null;
  gallery_title: string | null;
  photo_booth_single_bottom_text: string | null;
  photo_booth_single_logo_url: string | null;
  photo_booth_single_template_url: string | null;
  photo_booth_strip_bottom_text: string | null;
  photo_booth_strip_logo_url: string | null;
  photo_booth_strip_template_url: string | null;
  photo_booth_strip_style: any | null;
}

export const buildPublicPhotoBoothComposeOpts = (
  gallery: GalleryPublic | null,
  onTemplateLoadError?: ComposeOpts['onTemplateLoadError'],
): ComposeOpts => {
  const title = resolveGalleryTitle(gallery);
  const dateText = formatEventDate(gallery?.event_date || null);
  const titleRaw = gallery?.gallery_title || '';
  const hashtag = titleRaw.startsWith('#') ? titleRaw : undefined;
  const isStrip = gallery?.photo_booth_mode === 'strip';
  const persistedStyle = (gallery?.photo_booth_strip_style || {}) as PersistedPhotoBoothStripStyle;
  const rawTemplateUrl = isStrip
    ? gallery?.photo_booth_strip_template_url
    : gallery?.photo_booth_single_template_url;
  const templateUrl = isStrip
    ? resolvePhotoBoothTemplateSelection(rawTemplateUrl, persistedStyle.templateId)
    : rawTemplateUrl || null;

  return {
    title,
    dateText,
    hashtag,
    bottomText: (isStrip ? gallery?.photo_booth_strip_bottom_text : gallery?.photo_booth_single_bottom_text) || null,
    logoUrl: (isStrip ? gallery?.photo_booth_strip_logo_url : gallery?.photo_booth_single_logo_url) || null,
    templateUrl,
    backgroundMode: templateUrl
      ? (isStrip ? persistedStyle.backgroundMode ?? 'template' : 'template')
      : 'colour',
    templateId: isStrip && templateUrl ? persistedStyle.templateId ?? null : null,
    onTemplateLoadError,
    showBranding: !!gallery?.show_branding,
    style: isStrip ? persistedStyle : null,
  };
};

type Phase = 'preview' | 'captured' | 'saving' | 'saved';

// Each slot owns its Blob URL; previous shots stay stable while later shots arrive.
const CapturedPhotoThumbnail: React.FC<{ blob: Blob; alt: string }> = ({ blob, alt }) => {
  const [src, setSrc] = useState<string>();
  useEffect(() => {
    const url = URL.createObjectURL(blob);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [blob]);
  return src ? <img src={src} alt={alt} className="block w-full h-full object-cover" /> : null;
};



interface GuestPhotoBoothProps {
  /** When embedded in the unified guest app, the token is supplied directly. */
  tokenProp?: string;
  /** When provided, Cancel/close returns to the host app instead of navigating back. */
  onExit?: () => void;
  /** Rendered inline inside the unified guest app (no full-screen chrome/background/header). */
  embedded?: boolean;
  /** Fired after a session is successfully saved to the shared event gallery. */
  onSaved?: () => void;
}

export const GuestPhotoBooth: React.FC<GuestPhotoBoothProps> = ({ tokenProp, onExit, embedded = false, onSaved }) => {
  const { t } = useTranslation('common');
  const captureRun = useRef<AbortController | null>(null);
  const cameraRequest = useRef(0);
  const uploadSession = useRef<{token: string; uploaderName: string; outputs: {blob: Blob; filename: string; isStrip: boolean; saved: boolean}[]} | null>(null);
  const params = useParams<{ token: string }>();
  const token = tokenProp ?? params.token;
  const [gallery, setGallery] = useState<GalleryPublic | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [name, setName] = useState('');
  const [nameRequired, setNameRequired] = useState(false);
  const nameRef = useRef<HTMLInputElement | null>(null);
  const validateName = () => {
    if (name.trim()) return true;
    setNameRequired(true);
    nameRef.current?.focus();
    return false;
  };
  const [phase, setPhase] = useState<Phase>('preview');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null);
  const [capturedUrl, setCapturedUrl] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [streamReady, setStreamReady] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [stripPhotos, setStripPhotos] = useState<Blob[]>([]);
  const [stripActive, setStripActive] = useState(false);
  const [flash, setFlash] = useState(false);
  const [fallbackLinks, setFallbackLinks] = useState<{ name: string; url: string }[]>([]);


  const cameraFrameRef = useRef<HTMLDivElement | null>(null);
  const centerCamera = usePhotoBoothCameraFocus(cameraFrameRef);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const { upload, uploading } = usePhotoBoothUpload();

  const nameKey = token ? `gallery-uploader-name:${token}` : '';

  useEffect(() => {
    if (!token) return;
    try {
      if (sessionStorage.getItem(galleryPasswordKey(token))) setUnlocked(true);
      const saved = sessionStorage.getItem(nameKey);
      if (saved) setName(saved);
    } catch {}
  }, [token, nameKey]);

  useEffect(() => {
    if (!nameKey) return;
    try { if (name.trim()) sessionStorage.setItem(nameKey, name.trim()); } catch {}
  }, [name, nameKey]);

  // ---- Gallery / Photo Booth configuration loading ----------------------------------
  // A failed load is a *recoverable* state (Retry), never a thrown render error.
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  const isTransientLoadError = (error: unknown) => {
    const message = String((error as any)?.message || error || '').toLowerCase();
    if (/timeout|timed out|failed to fetch|network|connection refused|service unavailable|502|503|504|5\d\d/.test(message)) return true;
    if (typeof (error as any)?.status === 'number' && ((error as any).status >= 500 || (error as any).status === 429)) return true;
    return false;
  };

  useEffect(() => {
    if (!token) { setLoading(false); setNotFound(true); return; }
    captureRun.current?.abort();
    captureRun.current = null;
    uploadSession.current = null;
    savedRef.current = false;
    setPhase('preview');
    setCountdown(null);
    setStripActive(false);
    setStripPhotos([]);
    setCapturedBlob(null);
    setCapturedUrl(previous => { if (previous) URL.revokeObjectURL(previous); return null; });
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    setNotFound(false);
    setGallery(null);

    const loadGallery = async () => {
      const maxAttempts = 2;
      const retryDelayMs = 700;

      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        if (cancelled) return;
        if (attempt > 0) {
          await new Promise(resolve => setTimeout(resolve, retryDelayMs));
          if (cancelled) return;
        }

        try {
          const { data, error } = await (supabase as any).rpc('get_event_media_gallery_public', { _token: token });
          if (cancelled) return;

          const row = Array.isArray(data) ? data[0] : data;
          if (row) {
            // The approved booth is a four-capture strip, including events with the legacy single default.
            setGallery({ ...row, photo_booth_mode: 'strip' } as GalleryPublic);
            if (!cancelled) { setLoadError(null); setLoading(false); }
            return;
          }

          if (error) {
            if (isTransientLoadError(error) && attempt < maxAttempts - 1) {
              continue;
            }
            setLoadError('We could not load the Photo Booth. Please check your connection and try again.');
            setLoading(false);
            return;
          }

          setNotFound(true);
          if (!cancelled) { setLoading(false); }
          return;
        } catch (error) {
          if (cancelled) return;
          if (isTransientLoadError(error) && attempt < maxAttempts - 1) {
            continue;
          }
          setLoadError('We could not load the Photo Booth. Please check your connection and try again.');
          setLoading(false);
          return;
        }
      }
    };

    loadGallery();
    return () => { cancelled = true; };
  }, [token, loadAttempt]);

  const retryLoad = useCallback(() => setLoadAttempt(n => n + 1), []);

  const stopStream = useCallback(() => {
    cameraRequest.current += 1;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    setStreamReady(false);
  }, []);

  const [cameraError, setCameraError] = useState<{ kind: 'denied' | 'unavailable' | 'generic'; message: string } | null>(null);
  const [cameraStarting, setCameraStarting] = useState(false);
  // Guards against duplicate getUserMedia calls triggered by re-renders / StrictMode.
  const cameraInitRef = useRef<string | null>(null);

  const startCamera = useCallback(async (fm: 'user' | 'environment') => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraError({ kind: 'unavailable', message: "Camera isn't supported in this browser. Try the latest Chrome, Safari, or Firefox." });
      return;
    }
    setErrorMsg(null);
    setCameraError(null);
    setCameraStarting(true);
    stopStream();
    const request = cameraRequest.current;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: fm }, width: { ideal: 1920 }, height: { ideal: 1440 } },
      });
      if (request !== cameraRequest.current) { stream.getTracks().forEach(track => track.stop()); return; }
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.muted = true;
        await videoRef.current.play();
      }
      if (request !== cameraRequest.current) return;
      if (videoRef.current && videoRef.current.readyState >= 2 && videoRef.current.videoWidth > 0) setStreamReady(true);
    } catch (e: any) {
      if (request !== cameraRequest.current) return;
      streamRef.current?.getTracks().forEach(track => track.stop());
      streamRef.current = null;
      if (videoRef.current) videoRef.current.srcObject = null;
      setStreamReady(false);
      const name = e?.name || '';
      if (name === 'NotAllowedError' || name === 'SecurityError' || /Permission/i.test(e?.message || '')) {
        setCameraError({
          kind: 'denied',
          message: 'Camera access is blocked. Tap the padlock (or “aA”) in your browser’s address bar, allow Camera for this site, then tap Retry.',
        });
      } else if (name === 'NotFoundError' || name === 'OverconstrainedError' || name === 'DevicesNotFoundError') {
        setCameraError({ kind: 'unavailable', message: 'No compatible camera was found on this device.' });
      } else if (name === 'NotReadableError' || name === 'TrackStartError') {
        setCameraError({ kind: 'generic', message: 'Your camera is already in use by another app. Close it and tap Retry.' });
      } else {
        setCameraError({ kind: 'generic', message: e?.message || 'We could not start your camera. Please tap Retry.' });
      }
      cameraInitRef.current = null;
    } finally {
      if (request === cameraRequest.current) setCameraStarting(false);
    }
  }, [stopStream]);

  const mode: 'single' | 'strip' = gallery?.photo_booth_mode === 'strip' ? 'strip' : 'single';
  // Everything the camera depends on must be loaded before initialisation begins.
  const configReady = !loading && !loadError && !notFound && !!gallery;
  const ready = configReady && !!gallery && gallery.is_open && gallery.photo_booth_enabled && (!gallery.password_required || unlocked);

  // Single initialisation per (ready, phase, facingMode) combination.
  useEffect(() => {
    if (!ready || phase !== 'preview') return;
    const key = `${facingMode}`;
    if (cameraInitRef.current === key && streamRef.current) return;
    cameraInitRef.current = key;
    startCamera(facingMode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, phase, facingMode]);

  // Release the camera when leaving the preview phase or when config is no longer ready.
  useEffect(() => {
    if (ready && phase === 'preview') return;
    cameraInitRef.current = null;
    stopStream();
  }, [ready, phase, stopStream]);

  const retryCamera = useCallback(() => {
    cameraInitRef.current = null;
    setCameraError(null);
    startCamera(facingMode);
  }, [startCamera, facingMode]);

  // Safari can pause a camera preview after an interruption without ending its track.
  // Resume the same stream instead of opening a second camera or losing the strip.
  const resumePreview = useCallback(async () => {
    const video = videoRef.current;
    if (!video || !streamRef.current) return;
    if (video.srcObject !== streamRef.current) video.srcObject = streamRef.current;
    if (video.paused) await video.play();
  }, []);

  useEffect(() => {
    const resume = () => {
      if (document.visibilityState === 'visible' && ready && phase === 'preview') {
        void resumePreview().catch(() => { /* Capture reports a failure if the camera cannot resume. */ });
      }
    };
    document.addEventListener('visibilitychange', resume);
    return () => document.removeEventListener('visibilitychange', resume);
  }, [ready, phase, resumePreview]);

  // Unmount cleanup only — must not depend on changing values.
  const cleanupRef = useRef<() => void>(() => {});
  cleanupRef.current = () => { uploadSession.current = null; captureRun.current?.abort(); stopStream(); if (capturedUrl) URL.revokeObjectURL(capturedUrl); };
  useEffect(() => () => { cleanupRef.current(); }, []);


  const flipCamera = () => {
    setFacingMode(f => (f === 'user' ? 'environment' : 'user'));
  };

  const grabFrameBlob = async (): Promise<Blob | null> => {
    if (!videoRef.current || !streamReady) return null;
    const v = videoRef.current;
    if (v.readyState < 2 || !v.videoWidth || !v.videoHeight || streamRef.current?.getVideoTracks().some(track => track.readyState === 'ended')) return null;
    const frame = cameraFrameRef.current;
    const targetRatio = frame?.clientWidth && frame.clientHeight ? frame.clientWidth / frame.clientHeight : v.videoWidth / v.videoHeight;
    const cropWidth = Math.min(v.videoWidth, v.videoHeight * targetRatio);
    const cropHeight = Math.min(v.videoHeight, v.videoWidth / targetRatio);
    const w = Math.round(cropWidth);
    const h = Math.round(cropHeight);
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    // Mirror selfies to match preview
    if (facingMode === 'user') {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(v, (v.videoWidth - cropWidth) / 2, (v.videoHeight - cropHeight) / 2, cropWidth, cropHeight, 0, 0, w, h);
    return await new Promise<Blob | null>(res => canvas.toBlob(b => {
      // Release the graphics backing buffer after each shot, especially on iOS.
      canvas.width = 0;
      canvas.height = 0;
      res(b);
    }, 'image/jpeg', 0.9));
  };

  const buildComposeOpts = (): ComposeOpts => {
    return buildPublicPhotoBoothComposeOpts(gallery, (error) => {
      setErrorMsg(`The saved Photo Booth background could not be loaded. A safe colour background was used instead. (${error.message})`);
    });
  };

  // One cancellable run owns all four countdowns and frame captures. React renders
  // never restart it; late canvas/composition callbacks cannot revive a stopped run.
  const stopCapture = () => {
    captureRun.current?.abort();
    captureRun.current = null;
    setCountdown(null);
    setStripActive(false);
    setFlash(false);
  };

  const startCountdown = async () => {
    if (!streamReady || captureRun.current) return;
    if (!validateName()) return;
    nameRef.current?.blur();
    centerCamera();
    const run = new AbortController();
    captureRun.current = run;
    uploadSession.current = null;
    savedRef.current = false;
    setErrorMsg(null);
    setStripPhotos([]);
    setStripActive(true);
    const pause = (ms: number) => new Promise<void>(resolve => {
      if (run.signal.aborted) return resolve();
      const finish = () => { clearTimeout(timer); run.signal.removeEventListener('abort', finish); resolve(); };
      const timer = setTimeout(finish, ms);
      run.signal.addEventListener('abort', finish, { once: true });
    });
    const photos: Blob[] = [];
    try {
      for (let index = 0; index < STRIP_COUNT; index++) {
        setCountdown(COUNTDOWN_SECONDS);
        // Start resuming immediately without delaying the visible countdown.
        const playback = resumePreview().then(() => true, () => false);
        for (let second = COUNTDOWN_SECONDS; second > 0; second--) {
          if (run.signal.aborted) return;
          setCountdown(second);
          await pause(1000);
        }
        if (run.signal.aborted) return;
        setCountdown(null);
        if (!await playback) throw new Error(t('photoBoothSession.captureFailed'));
        if (run.signal.aborted) return;
        const blob = await grabFrameBlob();
        if (run.signal.aborted) return;
        if (!blob) throw new Error(t('photoBoothSession.captureFailed'));
        photos.push(blob);
        setStripPhotos([...photos]);
        setFlash(true);
        await pause(180);
        if (run.signal.aborted) return;
        setFlash(false);
        if (index < STRIP_COUNT - 1) await pause(520);
      }
      if (run.signal.aborted) return;
      const stripBlob = await composeStripBlob(photos, buildComposeOpts());
      if (run.signal.aborted) return;
      setCapturedBlob(stripBlob);
      if (capturedUrl) URL.revokeObjectURL(capturedUrl);
      setCapturedUrl(URL.createObjectURL(stripBlob));
      setPhase('captured');
      stopStream();
    } catch (error: any) {
      if (!run.signal.aborted) setErrorMsg(error?.message || t('photoBoothSession.captureFailed'));
    } finally {
      if (captureRun.current === run) { captureRun.current = null; setCountdown(null); setStripActive(false); setFlash(false); }
    }
  };

  const retake = () => {
    stopCapture();
    uploadSession.current = null;
    savedRef.current = false;
    if (capturedUrl) URL.revokeObjectURL(capturedUrl);
    setCapturedUrl(null);
    setCapturedBlob(null);
    setCountdown(null);
    setStripPhotos([]);
    setStripActive(false);
    setPhase('preview');
  };

  const cancel = () => {
    stopCapture();
    uploadSession.current = null;
    savedRef.current = false;
    if (capturedUrl) URL.revokeObjectURL(capturedUrl);
    setCapturedUrl(null);
    setCapturedBlob(null);
    setStripPhotos([]);
    setStripActive(false);
    setCountdown(null);
    setErrorMsg(null);
    // Embedded in the unified guest app: reset only, stay on the Photo Booth tab.
    if (embedded) { setPhase('preview'); return; }
    stopStream();
    if (onExit) { onExit(); return; }
    if (window.history.length > 1) window.history.back();
    else window.close();
  };

  // ---- Downloads (guest keeps a copy of the strip + original captures) ----
  const baseName = safeEventName(gallery?.event_name);

  // Mobile / tablet use the native share sheet; desktop keeps the existing anchor downloads.
  const isTouchDevice = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;

  const triggerDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  };

  const clearFallback = () => {
    fallbackLinks.forEach(l => URL.revokeObjectURL(l.url));
    setFallbackLinks([]);
  };

  const buildFileList = (): { blob: Blob; name: string }[] => {
    if (!capturedBlob) return [];
    return [
      { blob: capturedBlob, name: `${baseName}-Photo-Strip.jpg` },
      ...stripPhotos.map((b, i) => ({ blob: b, name: `${baseName}-Photo-${i + 1}.jpg` })),
    ];
  };

  // Files are prepared as soon as the strip is complete, so the share() call stays
  // directly attached to the guest's tap (required by iOS Safari).
  const preparedRef = useRef<File[] | null>(null);
  useEffect(() => {
    if (phase !== 'captured' || !capturedBlob) { preparedRef.current = null; return; }
    preparedRef.current = buildFileList().map(f => new File([f.blob], f.name, { type: 'image/jpeg' }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, capturedBlob, stripPhotos, baseName]);

  const showFallbackLinks = () => {
    clearFallback();
    setFallbackLinks(buildFileList().map(f => ({ name: f.name, url: URL.createObjectURL(f.blob) })));
  };

  const downloadAll = async () => {
    const files = preparedRef.current ?? buildFileList().map(f => new File([f.blob], f.name, { type: 'image/jpeg' }));
    if (files.length === 0) return;

    const nav = navigator as Navigator & { canShare?: (d: any) => boolean; share?: (d: any) => Promise<void> };
    if (isTouchDevice && nav.share && nav.canShare && nav.canShare({ files })) {
      try {
        await nav.share({ files });
      } catch (e: any) {
        // Closing the sheet is a cancellation — stay silent.
        if (e?.name !== 'AbortError') showFallbackLinks();
      }
      return;
    }

    files.forEach((f, i) => setTimeout(() => triggerDownload(f, f.name), i * 400));
  };

  // Guards against saving the same completed session twice (double tap / retry after a failed save).
  const savingRef = useRef(false);
  const savedRef = useRef(false);

  const downloadAndSave = async () => {
    if (!capturedBlob || !token || stripPhotos.length !== STRIP_COUNT) return;
    if (!validateName()) return;
    if (savingRef.current || savedRef.current) return;
    savingRef.current = true;
    setPhase('saving');
    setErrorMsg(null);
    if (!uploadSession.current) {
      const stamp = Date.now();
      uploadSession.current = { token, uploaderName: name.trim(), outputs: [
        {blob: capturedBlob, filename: `photobooth-strip-${stamp}.jpg`, isStrip: true, saved: false},
        ...stripPhotos.map((blob, i) => ({blob, filename: `photobooth-${stamp}-${i + 1}.jpg`, isStrip: false, saved: false})),
      ] };
    }
    const session = uploadSession.current;
    try {
      // Native sharing must start on the tap. Cancelling it does not cancel server saving.
      try { await downloadAll(); } catch { showFallbackLinks(); }
      if (uploadSession.current !== session) return;
      for (const output of session.outputs) {
        if (output.saved) continue;
        const ok = await upload(output.blob, {token: session.token, mime: 'image/jpeg', uploaderName: session.uploaderName, filename: output.filename, isStrip: output.isStrip});
        if (uploadSession.current !== session) return;
        if (!ok) throw new Error('incomplete');
        output.saved = true;
      }
      savedRef.current = true;
      setPhase('saved');
      if (capturedUrl) URL.revokeObjectURL(capturedUrl);
      setCapturedBlob(null);
      setCapturedUrl(null);
      setStripPhotos([]);
      onSaved?.();
    } catch {
      if (uploadSession.current !== session) return;
      setPhase('captured');
      setErrorMsg(t('photoBoothSession.partial', {saved: session.outputs.filter(output => output.saved).length, total: session.outputs.length}));
    } finally { savingRef.current = false; }
  };

  const theme = resolveGalleryTheme(gallery);
  const accent = theme.themeColor;
  const accentSoftBg = `${accent}1A`;

  if (loading) {
    const preparing = (
      <div className={`flex flex-col items-center justify-center gap-3 py-12 ${embedded ? publicUploadStyles.photoBoothStatePanel : ''}`} role="status" aria-live="polite">
        <Loader2 className="animate-spin motion-reduce:animate-none h-8 w-8" style={{ color: accent }} />
        <p className={`text-base font-medium ${embedded ? publicUploadStyles.sectionHeading : theme.textClass}`}>Opening Photo Booth…</p>
      </div>
    );
    return embedded
      ? preparing
      : <div className={`min-h-screen flex items-center justify-center ${theme.bgClass}`} style={theme.pageStyle}>{preparing}</div>;
  }
  if (loadError) {
    const errorCard = (
      <Card className={`p-8 max-w-md mx-auto text-center ${theme.surfaceClass} ${theme.textClass} ${publicUploadStyles.uploadPanel} ${publicUploadStyles.photoBoothStatePanel}`}>
        <AlertCircle className="h-10 w-10 mx-auto mb-4 text-red-500" />
        <h2 className="text-lg font-semibold mb-2">We couldn’t open the Photo Booth</h2>
        <p className={`text-sm ${publicUploadStyles.secondaryText}`}>{loadError}</p>
        <Button type="button" className={`lv-premium-shade mt-5 h-11 w-full text-white ${publicUploadStyles.primaryAction}`} onClick={retryLoad}>
          <RotateCcw className="h-4 w-4 mr-2" /> Retry
        </Button>
      </Card>
    );
    return embedded ? <div className="py-8">{errorCard}</div> : (
      <div className={`min-h-screen flex items-center justify-center px-4 ${theme.bgClass}`} style={theme.pageStyle}>{errorCard}</div>
    );
  }
  if (notFound || !gallery) {
    return (
      <div className={`min-h-screen flex items-center justify-center px-4 ${theme.bgClass}`} style={theme.pageStyle}>
        <Card className={`p-8 max-w-md text-center ${theme.surfaceClass} ${theme.textClass} ${publicUploadStyles.uploadPanel} ${publicUploadStyles.photoBoothStatePanel}`}>
          <AlertCircle className="h-12 w-12 mx-auto mb-4 text-red-500" />
          <h1 className="text-xl font-semibold mb-2">Photo Booth link not found</h1>
          <p className={`text-sm ${publicUploadStyles.secondaryText}`}>This link is invalid or has been closed by the host.</p>
        </Card>
      </div>
    );
  }

  if (gallery.password_required && !unlocked && token) {
    return <GalleryPasswordGate token={token} title={`${gallery.event_name} — password required`} onVerified={() => setUnlocked(true)} theme={theme} />;
  }
  if (!gallery.is_open || !gallery.photo_booth_enabled) {
    return (
      <div className={`min-h-screen flex items-center justify-center px-4 ${theme.bgClass}`} style={theme.pageStyle}>
        <Card className={`p-8 max-w-md text-center ${theme.surfaceClass} ${theme.textClass} ${publicUploadStyles.uploadPanel} ${publicUploadStyles.photoBoothStatePanel}`}>
          <Camera className="h-12 w-12 mx-auto mb-4" style={{ color: accent }} />
          <h1 className="text-xl font-semibold mb-2">{gallery.event_name}</h1>
          <p className={`text-sm ${publicUploadStyles.secondaryText}`}>
            {!gallery.is_open ? 'The host has closed this gallery.' : 'The Photo Booth is not enabled for this event.'}
          </p>
        </Card>
      </div>
    );
  }

  const couple = [gallery.partner1_name, gallery.partner2_name].filter(Boolean).join(' & ');
  const title = resolveGalleryTitle(gallery);
  const isCameraSupported = typeof window !== 'undefined' && !!navigator?.mediaDevices?.getUserMedia;
  const startLabel = t('mediaMobile.start');
  const stripProgress = stripPhotos.length; // 0..STRIP_COUNT
  const stripBusy = stripActive || (mode === 'strip' && countdown !== null);

  return (
    <div className={embedded ? 'relative overflow-x-hidden' : 'relative min-h-screen px-4 py-6 pt-8 overflow-x-hidden'}>
      {!embedded && (
        <>
          <SeoHead title={`${gallery.event_name} — Photo Booth`} description="Snap a photo straight into the event gallery." />
          <div
            className="fixed inset-0"
            style={{ backgroundImage: `url(${PHOTO_BOOTH_BG})`, backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat', backgroundColor: '#2b1a12' }}
            aria-hidden="true"
          />
          <div className="fixed inset-0 bg-black/25" aria-hidden="true" />
        </>
      )}
      <div className="relative z-10 max-w-md mx-auto">
        {!embedded && (
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full mb-3 border border-white/20" style={{ backgroundColor: accentSoftBg }}>
            <Camera className="h-6 w-6" style={{ color: accent }} />
          </div>
          <h1 className="text-2xl font-semibold leading-tight text-white">Digital Photo Booth</h1>
          <p className="text-lg mt-1 text-white/90">{title}</p>
          <p className="text-sm mt-2 text-white/70">
            {mode === 'strip' ? `Get ready to take ${STRIP_COUNT} photos.` : 'Get ready to take a photo.'}
          </p>
        </div>
        )}

        {phase === 'saved' ? (
          <Card className={`p-7 text-center ${theme.surfaceClass} ${theme.textClass} ${publicUploadStyles.uploadPanel} ${publicUploadStyles.photoBoothStatePanel}`} data-public-photo-booth-surface="success">
            <div className={`inline-flex w-16 h-16 rounded-full items-center justify-center mb-4 ${publicUploadStyles.successIconCircle}`}>
              <Heart className="h-8 w-8" style={{ color: accent }} fill={accent} />
            </div>
            <h2 className="text-xl font-semibold">Thanks{name.trim() ? `, ${name.trim().split(/\s+/)[0]}` : ''}!</h2>
            <p className={`text-sm mt-2 ${publicUploadStyles.secondaryText}`}>
              {mode === 'strip' ? 'Your photo strip has been added to the gallery.' : 'Your photo has been added to the gallery.'}
            </p>
            <div className="mt-6 space-y-2">
              <Button
                className={`lv-premium-shade w-full h-11 text-white ${publicUploadStyles.primaryAction}`}
                onClick={retake}
              >
                {mode === 'strip' ? 'Make another strip' : 'Take another photo'}
              </Button>
              {onExit && (
                <Button type="button" variant="ghost" className={`w-full h-11 text-base ${publicUploadStyles.secondaryAction}`} onClick={() => { stopStream(); onExit(); }}>
                  <X className="h-4 w-4 mr-2" /> Close Photo Booth
                </Button>
              )}
            </div>
          </Card>
        ) : (
          <Card className={`p-5 space-y-5 border ${theme.surfaceClass} ${theme.textClass} ${publicUploadStyles.uploadPanel} ${publicUploadStyles.photoBoothPanel}`} data-public-photo-booth-surface="form">
            <div>
              <Label htmlFor="pb-name" className={`text-lg font-bold ${publicUploadStyles.sectionHeading}`}>{t('photoBoothSession.nameLabel')} <span className={publicUploadStyles.requiredMark}>*</span></Label>
              <Input id="pb-name" ref={nameRef} enterKeyHint="done" onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.blur(); } }} onBlur={e => { if (phase === 'preview' && !stripActive && e.currentTarget.value.trim()) centerCamera(); }} aria-required="true" aria-invalid={nameRequired || undefined} className={`h-12 text-base mt-2 border ${publicUploadStyles.field} ${nameRequired ? publicUploadStyles.photoBoothNameRequired : ''}`} value={name} onChange={e => { setName(e.target.value); if (e.target.value.trim()) setNameRequired(false); }} placeholder={t('photoBoothSession.namePlaceholder')} />
            </div>
            {mode === 'strip' && <h2 className={`text-lg font-bold text-center ${publicUploadStyles.sectionHeading}`}>{t('photoBoothSession.captureNote')}</h2>}


            {!isCameraSupported && (
              <div className={`rounded-md border text-sm p-3 ${publicUploadStyles.photoBoothWarning}`}>
                Camera isn't supported in this browser. Try the latest Chrome, Safari, or Firefox.
              </div>
            )}

            {isCameraSupported && cameraError && (
              <div className={`rounded-md border text-sm p-3 space-y-3 ${publicUploadStyles.photoBoothWarning}`} role="alert">
                <div className="flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" /> <span>{cameraError.message}</span>
                </div>
                {cameraError.kind !== 'unavailable' && (
                  <Button
                    type="button"
                    className={`lv-premium-shade w-full h-10 text-white ${publicUploadStyles.primaryAction}`}
                    onClick={retryCamera}
                    disabled={cameraStarting}
                  >
                    {cameraStarting
                      ? <><Loader2 className="h-4 w-4 mr-2 animate-spin motion-reduce:animate-none" /> Retrying…</>
                      : <><RotateCcw className="h-4 w-4 mr-2" /> Retry</>}
                  </Button>
                )}
              </div>
            )}


            {errorMsg && (
              <div className={`rounded-md border text-sm p-3 flex items-start gap-2 ${publicUploadStyles.guestbookError}`} role="alert">
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" /> <span>{errorMsg}</span>
              </div>
            )}

            {phase === 'captured' && capturedUrl ? (
              <div className={`rounded-lg overflow-hidden flex items-center justify-center p-3 ${publicUploadStyles.photoBoothCapturedPreview}`}>
                <img
                  src={capturedUrl}
                  alt={mode === 'strip' ? 'Photo strip preview' : 'Captured photo'}
                  className="max-h-[70vh] w-auto mx-auto object-contain"
                />
              </div>
            ) : (
              <div className="relative aspect-[3/4]" data-photo-booth-camera-reference>
              <div ref={cameraFrameRef} className={`absolute inset-y-0 -left-5 -right-5 md:-left-6 md:-right-6 overflow-hidden bg-black border ${publicUploadStyles.photoBoothCameraFrame}`}>
                <video
                  ref={videoRef}
                  className="absolute inset-0 w-full h-full object-cover"
                  onLoadedData={e => { if (e.currentTarget.videoWidth > 0 && streamRef.current && e.currentTarget.srcObject === streamRef.current) setStreamReady(true); }}
                  onPlaying={e => { if (e.currentTarget.videoWidth > 0 && streamRef.current) setStreamReady(true); }}
                  style={{ transform: facingMode === 'user' ? 'scaleX(-1)' : undefined, visibility: streamReady ? 'visible' : 'hidden' }}
                  playsInline muted autoPlay
                  onPause={() => {
                    if (phase === 'preview' && streamReady && document.visibilityState === 'visible') {
                      void resumePreview().catch(() => {});
                    }
                  }}
                />
                {phase === 'preview' && !streamReady && !cameraError && isCameraSupported && countdown === null && (
                  <div className={`absolute inset-0 flex items-center justify-center text-sm ${publicUploadStyles.photoBoothCameraLoading}`}>
                    <Loader2 className="animate-spin motion-reduce:animate-none h-6 w-6 mr-2" /> Starting camera…
                  </div>
                )}
                {mode === 'strip' && stripBusy && (
                  <div className={`absolute top-2 left-1/2 -translate-x-1/2 text-xs px-3 py-1 rounded-full ${publicUploadStyles.photoBoothProgressPill}`}>
                    Photo {Math.min(stripProgress + 1, STRIP_COUNT)} of {STRIP_COUNT}
                  </div>
                )}
                {countdown !== null && countdown > 0 && (
                  <div className={`absolute inset-0 flex items-center justify-center pointer-events-none ${publicUploadStyles.photoBoothCountdownOverlay}`}>
                    <span
                      key={countdown}
                      className="text-white font-bold drop-shadow-lg animate-scale-in motion-reduce:animate-none"
                      style={{ fontSize: 'clamp(96px, 40vw, 200px)', lineHeight: 1 }}
                    >
                      {countdown}
                    </span>
                  </div>
                )}
                {flash && (
                  <div className="absolute inset-0 bg-white opacity-80 pointer-events-none transition-opacity" />
                )}
              </div>
              </div>
            )}

            {/* Strip thumbnails progress (during capture) */}
            {mode === 'strip' && phase === 'preview' && (
              <div className="space-y-2">
                <div className="grid grid-cols-4 gap-2">
                {Array.from({ length: STRIP_COUNT }).map((_, i) => (
                  <div
                    key={i}
                    className={`min-w-0 aspect-[3/4] rounded border ${publicUploadStyles.photoBoothSlot} ${i < stripProgress ? publicUploadStyles.photoBoothSlotComplete : ''} ${i === stripProgress && stripBusy ? publicUploadStyles.photoBoothSlotActive : ''}`}
                    data-photo-booth-slot={i + 1}
                  >
                    {i < stripProgress && (
                      <CapturedPhotoThumbnail blob={stripPhotos[i]} alt={t('photoBoothSession.capturedPhoto', { number: i + 1 })} />
                    )}
                  </div>
                ))}
                </div>
              </div>
            )}



            {phase === 'preview' && (
              <div className="flex gap-2" data-photo-booth-actions>


                  <Button
                    type="button"
                    variant="ghost"
                    className={`min-w-0 flex-1 h-12 px-2 text-sm text-white shadow-none ${publicUploadStyles.secondaryAction} ${publicUploadStyles.photoBoothNoBlackBorder}`}
                    onClick={flipCamera}
                    disabled={!isCameraSupported || countdown !== null || stripActive}
                  >
                    <RefreshCw className="h-4 w-4 mr-1 shrink-0" /> {t('mediaMobile.flip')}
                  </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className={`min-w-0 flex-[1.2] h-12 px-2 text-white text-sm shadow-none ${publicUploadStyles.primaryAction}`}
                  disabled={!isCameraSupported || !streamReady || countdown !== null || stripActive}
                  onClick={startCountdown}
                >
                  <Camera className="h-4 w-4 mr-1 shrink-0" />
                  {startLabel}
                </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className={`min-w-0 flex-1 h-12 px-2 text-sm text-white shadow-none ${publicUploadStyles.guestbookDangerAction} ${publicUploadStyles.photoBoothNoBlackBorder}`}
                    onClick={() => {
                      if (countdown !== null || stripActive) {
                        stopCapture();
                        setStripPhotos([]);
                        return;
                      }
                      cancel();
                    }}
                  >
                    <X className="h-4 w-4 mr-2" /> {t('cancel')}
                  </Button>
              </div>
            )}

            {(phase === 'captured' || phase === 'saving') && (
              <div className="space-y-2.5">
                <Button
                  type="button"
                  variant="ghost"
                  className={`w-full h-12 text-white text-base shadow-none ${publicUploadStyles.primaryAction}`}
                  onClick={downloadAndSave}
                  disabled={uploading || phase === 'saving' || !capturedBlob}
                >
                  {uploading || phase === 'saving' ? (
                    <><Loader2 className="h-5 w-5 mr-2 animate-spin motion-reduce:animate-none" /> Saving…</>
                  ) : (
                    <><Download className="h-5 w-5 mr-2" /> Download and Save</>
                  )}
                </Button>
                {fallbackLinks.length > 0 && (
                  <div className="space-y-2">
                    {fallbackLinks.map(l => (
                      <a
                        key={l.name}
                        href={l.url}
                        download={l.name}
                        className={`flex items-center gap-2 rounded-md border px-3 py-2 text-sm ${publicUploadStyles.secondaryAction}`}
                      >
                        <Download className="h-4 w-4 shrink-0" /> <span className="truncate">{l.name}</span>
                      </a>
                    ))}
                  </div>
                )}
                <div className="flex gap-2">

                  <Button
                    type="button"
                    variant="outline"
                    className={`lv-premium-shade flex-1 h-11 text-base border-2 ${publicUploadStyles.secondaryAction}`}
                    onClick={retake}
                    disabled={phase === 'saving'}
                  >
                    <RotateCcw className="h-4 w-4 mr-2" /> Retake
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className={`ww-emboss-red flex-1 h-11 text-base text-white ${publicUploadStyles.guestbookDangerAction} ${publicUploadStyles.photoBoothNoBlackBorder}`}
                    onClick={cancel}
                    disabled={phase === 'saving'}
                  >
                    <X className="h-4 w-4 mr-2" /> Cancel
                  </Button>
                </div>
              </div>
            )}
          </Card>
        )}

        {!embedded && theme.showBranding && (
          <div className="mt-8 flex justify-center">
            <GalleryFooterLogo />
          </div>
        )}
      </div>
    </div>
  );

};

export default GuestPhotoBooth;
