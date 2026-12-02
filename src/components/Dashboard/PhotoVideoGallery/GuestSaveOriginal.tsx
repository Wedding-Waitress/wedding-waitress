import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Download, Loader2, Share2, X } from 'lucide-react';
import type { BrowseItem } from './GuestBrowseGallery';
import { downloadGuestOriginal } from './guestOriginalDownload';
import { prepareOriginalFile, MAX_NATIVE_SAVE_BYTES } from '@/lib/prepareOriginalFile';

/** A deliberate second tap preserves the transient activation required by native file sharing. */
export function GuestSaveOriginal({ item, filename, onClose }: {item: BrowseItem; filename: string; onClose: () => void}) {
  const { t } = useTranslation('common');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [requested, setRequested] = useState(false);
  const [tooLarge, setTooLarge] = useState((item.byte_size || 0) > MAX_NATIVE_SAVE_BYTES);
  const controller = useRef<AbortController | null>(null);
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => { const previous = document.activeElement as HTMLElement | null; close.current?.focus(); return () => { controller.current?.abort(); if (previous?.isConnected) previous.focus(); }; }, []);
  const canPrepare = typeof navigator.share === 'function' && typeof navigator.canShare === 'function' && !tooLarge;
  const prepare = async () => {
    const request = new AbortController(); controller.current?.abort(); controller.current = request;
    setBusy(true); setError(false);
    try {
      const original = await prepareOriginalFile(item.signed_url, filename, item.mime_type, request.signal);
      if (!navigator.canShare({ files: [original] })) throw Error('Unsupported file');
      if (!request.signal.aborted) setFile(original);
    } catch (cause) {
      if (!request.signal.aborted) { if (cause instanceof Error && cause.message === 'FILE_TOO_LARGE') setTooLarge(true); else setError(true); }
    } finally { if (!request.signal.aborted) setBusy(false); }
  };
  const share = async () => {
    if (!file) return;
    try { await navigator.share({files: [file]}); }
    catch (cause) { if (!(cause instanceof Error && cause.name === 'AbortError')) setError(true); }
  };
  return <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/80 p-4" onKeyDown={e => { e.stopPropagation(); if (e.key === 'Escape') onClose(); if (e.key === 'Tab') { const buttons = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')]; const first = buttons[0], last = buttons.at(-1); if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); } } }}>
    <section role="dialog" aria-modal="true" aria-labelledby="save-original-title" className="w-full max-w-sm rounded-2xl border border-white/25 bg-[#28160e] p-4 text-white space-y-3">
      <div className="flex items-center justify-between gap-2"><h2 id="save-original-title" className="text-lg font-bold">{t('mediaMobile.saveTitle')}</h2><button ref={close} type="button" onClick={onClose} className="p-3" aria-label={t('close')}><X className="h-5 w-5" /></button></div>
      <p className="text-sm text-white/80">{t('mediaMobile.saveHint')}</p>
      {canPrepare && <button type="button" disabled={busy} onClick={file ? share : prepare} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-green-700 p-3 font-semibold disabled:opacity-60">{busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Share2 className="h-5 w-5" />}{busy ? t('loading') : file ? t('mediaMobile.nativeSave') : t('mediaMobile.prepare')}</button>}
      {(tooLarge || !canPrepare) && <p className="text-sm text-white/80">{t('mediaMobile.largeHint')}</p>}
      <button type="button" onClick={() => { controller.current?.abort(); setBusy(false); setFile(null); void downloadGuestOriginal(item.signed_url, filename); setRequested(true); }} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-white/40 p-3"><Download className="h-5 w-5" />{t('mediaMobile.files')}</button>
      {error && <p role="alert">{t('error')} {t('mediaMobile.files')}</p>}
      {requested && <p role="status" className="text-sm">{t('mediaMobile.downloadStarted')}</p>}
    </section>
  </div>;
}
