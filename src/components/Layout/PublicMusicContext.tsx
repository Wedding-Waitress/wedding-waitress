import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { isPublicLanguageRoute } from '@/i18n/publicLanguageRoutes';

export const PUBLIC_MUSIC_SOURCE = '/audio/wedding-waitress-background.m4a';
export const PUBLIC_MUSIC_SESSION_KEY = 'ww.public-background-music.v1';
export function isPublicMusicRoute(pathname: string) {
  const path = pathname.replace(/\/+$/, '') || '/';
  return (isPublicLanguageRoute(path) && !path.startsWith('/s/')) || /^\/venues(?:\/[^/]+)?\/?$/.test(path);
}
function readVisit() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(PUBLIC_MUSIC_SESSION_KEY) || 'null');
    return { enabled: saved?.enabled === true, position: Number.isFinite(saved?.position) && saved.position >= 0 ? saved.position : 0 };
  } catch { return { enabled: false, position: 0 }; }
}
interface PublicMusicControl { available: boolean; audible: boolean; pending: boolean; toggleSound: () => void }
const PublicMusicContext = createContext<PublicMusicControl | null>(null);
export const usePublicMusic = () => useContext(PublicMusicContext);

/** Mounted above route Suspense: page/header remounts never replace the audio. */
export function PublicMusicProvider({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const available = isPublicMusicRoute(pathname);
  const publicRef = useRef(available);
  publicRef.current = available;
  const [visit] = useState(readVisit);
  const desired = useRef(visit.enabled);
  const position = useRef(visit.position);
  const restorePosition = useRef(true);
  const audioRef = useRef<HTMLAudioElement>(null);
  const generation = useRef(0);
  const busy = useRef(false);
  const lastSaved = useRef(0);
  const [audible, setAudible] = useState(false);
  const [pending, setPending] = useState(false);
  const syncPlayback = useCallback(() => {
    const audio = audioRef.current;
    setAudible(Boolean(publicRef.current && audio && !audio.muted && !audio.paused && !audio.ended && audio.volume > 0 && !audio.error));
  }, []);
  const saveVisit = useCallback(() => {
    const audio = audioRef.current;
    if (audio && !restorePosition.current && Number.isFinite(audio.currentTime)) position.current = audio.currentTime;
    try { sessionStorage.setItem(PUBLIC_MUSIC_SESSION_KEY, JSON.stringify({ enabled: desired.current, position: position.current })); } catch { /* In-memory controls still work when storage is unavailable. */ }
  }, []);
  const playMusic = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio || !publicRef.current || !desired.current || busy.current) return;
    const request = ++generation.current;
    busy.current = true;
    setPending(true);
    try {
      if (audio.error) { restorePosition.current = true; audio.load(); }
      audio.muted = false;
      if (audio.volume === 0) audio.volume = 1;
      await audio.play();
      if (request !== generation.current) return;
      if (!publicRef.current || !desired.current) { audio.muted = true; audio.pause(); }
      syncPlayback();
    } catch {
      if (request === generation.current) { audio.muted = true; syncPlayback(); }
    } finally {
      if (request === generation.current) { busy.current = false; setPending(false); saveVisit(); }
    }
  }, [saveVisit, syncPlayback]);
  const toggleSound = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !publicRef.current) return;
    if (busy.current || (!audio.muted && !audio.paused && !audio.error)) {
      desired.current = false;
      generation.current++;
      audio.muted = true;
      if (busy.current) audio.pause();
      busy.current = false;
      setPending(false);
      syncPlayback();
      saveVisit();
    } else {
      desired.current = true;
      saveVisit();
      // Called synchronously by the speaker gesture, before awaiting anything.
      void playMusic();
    }
  }, [playMusic, saveVisit, syncPlayback]);
  useEffect(() => {
    if (available) { if (desired.current) void playMusic(); return; }
    generation.current++;
    busy.current = false;
    setPending(false);
    const audio = audioRef.current;
    if (audio) { audio.muted = true; audio.pause(); }
    syncPlayback();
    saveVisit();
  }, [available, playMusic, saveVisit, syncPlayback]);
  useEffect(() => {
    const leaveDocument = () => {
      saveVisit();
      generation.current++;
      busy.current = false;
      setPending(false);
      if (audioRef.current) { audioRef.current.muted = true; audioRef.current.pause(); }
      syncPlayback();
    };
    const returnDocument = (event: PageTransitionEvent) => {
      if (event.persisted && publicRef.current && desired.current) void playMusic();
    };
    window.addEventListener('pagehide', leaveDocument);
    window.addEventListener('pageshow', returnDocument);
    document.addEventListener('visibilitychange', saveVisit);
    const audio = audioRef.current;
    return () => {
      saveVisit();
      generation.current++;
      if (audio) { audio.muted = true; audio.pause(); }
      window.removeEventListener('pagehide', leaveDocument);
      window.removeEventListener('pageshow', returnDocument);
      document.removeEventListener('visibilitychange', saveVisit);
    };
  }, [playMusic, saveVisit, syncPlayback]);
  const control = useMemo(() => ({ available, audible, pending, toggleSound }), [available, audible, pending, toggleSound]);
  return <PublicMusicContext.Provider value={control}>
    <audio ref={audioRef} data-public-background-music src={PUBLIC_MUSIC_SOURCE} muted loop preload="none" hidden aria-hidden="true"
      onLoadedMetadata={() => {
        const audio = audioRef.current;
        if (!audio || !restorePosition.current) return;
        if (position.current > 0 && Number.isFinite(audio.duration) && audio.duration > 0) audio.currentTime = position.current % audio.duration;
        restorePosition.current = false;
      }}
      onTimeUpdate={() => { if (Date.now() - lastSaved.current > 1000) { lastSaved.current = Date.now(); saveVisit(); } }}
      onPlaying={syncPlayback} onPause={syncPlayback} onEnded={syncPlayback} onVolumeChange={syncPlayback}
      onError={() => { if (audioRef.current) audioRef.current.muted = true; syncPlayback(); }} />
    {children}
  </PublicMusicContext.Provider>;
}
