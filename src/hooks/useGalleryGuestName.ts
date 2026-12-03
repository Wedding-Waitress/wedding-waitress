import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type FocusEvent } from 'react';
const nameListeners = new Set<() => void>();
const unavailableStorageNames = new Map<string, string>();
const keyFor = (token?: string) => token ? 'gallery-uploader-name:' + token : '';
function readName(key: string) {
  if (!key) return '';
  for (const storage of ['localStorage', 'sessionStorage'] as const) {
    try { const value = window[storage].getItem(key); if (value?.trim()) return value.trim(); } catch { /* Restricted browser storage. */ }
  }
  return unavailableStorageNames.get(key) || '';
}
function subscribe(listener: () => void) {
  nameListeners.add(listener); window.addEventListener('storage', listener);
  return () => { nameListeners.delete(listener); window.removeEventListener('storage', listener); };
}
/** One guest identity per private event gallery. Drafts remain editable until blur or submission. */
export function useGalleryGuestName(token?: string) {
  const key = keyFor(token);
  const snapshot = useCallback(() => readName(key), [key]);
  const rememberedName = useSyncExternalStore(subscribe, snapshot, () => '');
  useEffect(() => {
    if (!key || !rememberedName) return;
    try { if (window.localStorage.getItem(key) !== rememberedName) window.localStorage.setItem(key, rememberedName); } catch { /* Session/memory identity remains available. */ }
  }, [key, rememberedName]);
  const [draft, setDraft] = useState({key, value: ''});
  const name = rememberedName || (draft.key === key ? draft.value : '');
  const setName = useCallback((value: string) => setDraft({key, value}), [key]);
  const rememberName = useCallback(() => {
    const value = name.trim().replace(/\s+/g, ' '); if (!key || !value) return false;
    let saved = false;
    for (const storage of ['localStorage', 'sessionStorage'] as const) {
      try { window[storage].setItem(key, value); saved = true; } catch { /* Keep the same-tab identity usable. */ }
    }
    if (saved) unavailableStorageNames.delete(key); else unavailableStorageNames.set(key, value);
    nameListeners.forEach(listener => listener()); return true;
  }, [key, name]);
  return {name, setName, rememberedName, rememberName};
}
/** Preserve the Photo Booth's synchronous focus gesture, with shared scroll/highlight behavior. */
export function useGalleryGuestNameValidation(name: string, rememberName: () => boolean) {
  const nameRef = useRef<HTMLInputElement>(null);
  const [nameRequired, setNameRequired] = useState(false);
  const pointerAction = useRef<HTMLElement | null>(null);
  const pendingBlur = useRef<{commit: () => void; cancel: () => void} | null>(null);
  const onNameFocus = () => { pendingBlur.current?.cancel(); pendingBlur.current = null; };
  useEffect(() => {
    const down = (event: PointerEvent) => { pointerAction.current = document.activeElement === nameRef.current && event.target instanceof Element ? event.target.closest<HTMLElement>('button, a[href], [role="button"]') : null; };
    const up = () => { pointerAction.current = null; };
    document.addEventListener('pointerdown', down, true); document.addEventListener('pointerup', up, true);
    return () => { document.removeEventListener('pointerdown', down, true); document.removeEventListener('pointerup', up, true); pendingBlur.current?.cancel(); };
  }, []);
  const onNameBlur = (event: FocusEvent<HTMLInputElement>) => {
    onNameFocus();
    const target = event.relatedTarget instanceof Element ? event.relatedTarget.closest<HTMLElement>('button, a[href], [role="button"]') : pointerAction.current;
    if (!target) { rememberName(); return; }
    // The click must reach its original button before removing a field above it.
    const cancel = () => { document.removeEventListener('click', commit, true); };
    const commit = () => { cancel(); pendingBlur.current = null; rememberName(); };
    pendingBlur.current = {commit, cancel}; document.addEventListener('click', commit, {once: true, capture: true});
  };
  useEffect(() => { if (name.trim()) setNameRequired(false); }, [name]);
  const validateName = () => {
    if (name.trim()) { rememberName(); return true; }
    setNameRequired(true);
    nameRef.current?.focus();
    nameRef.current?.scrollIntoView?.({block: 'center', behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
    return false;
  };
  return {nameRef, nameRequired: nameRequired && !name.trim(), validateName, onNameBlur, onNameFocus};
}
