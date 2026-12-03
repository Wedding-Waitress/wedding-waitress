/** Preserve the private signed grant while giving native savers a same-site, correctly named response. */
export function guestOriginalUrl(source: string, filename: string) {
  try {
    const url = new URL(source);
    if (url.protocol !== 'https:' || url.hostname !== 'xytxkidpourwdbzzwcdp.supabase.co' || !((url.pathname.startsWith('/storage/v1/object/sign/event-media/') && url.searchParams.get('token')) || (url.pathname === '/functions/v1/video-wishes-media' && url.searchParams.get('access')))) return source;
    const delivery = new URL('/gallery-original/' + encodeURIComponent(filename || url.pathname.split('/').pop() || 'original'), window.location.origin);
    delivery.searchParams.set('source', source); return delivery.toString();
  } catch { return source; }
}

/** Saved copies use the download time; this leaves the stored/private original and its grants unchanged. */
export function guestDownloadCopyUrl(source: string, filename: string) {
  const original = guestOriginalUrl(source, filename);
  try { const url = new URL(original); if(url.origin !== window.location.origin || !url.pathname.startsWith('/gallery-original/')) return original;
    url.searchParams.set('copy-date','now'); url.searchParams.set('tz',String(-new Date().getTimezoneOffset())); return url.toString();
  } catch { return original; }
}
