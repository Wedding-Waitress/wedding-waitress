/** Preserve the private signed grant while giving native savers a same-site, correctly named response. */
export function guestOriginalUrl(source: string, filename: string) {
  try {
    const url = new URL(source);
    if (url.protocol !== 'https:' || url.hostname !== 'xytxkidpourwdbzzwcdp.supabase.co' || !((url.pathname.startsWith('/storage/v1/object/sign/event-media/') && url.searchParams.get('token')) || (url.pathname === '/functions/v1/video-wishes-media' && url.searchParams.get('access')))) return source;
    const delivery = new URL('/gallery-original/' + encodeURIComponent(filename || url.pathname.split('/').pop() || 'original'), window.location.origin);
    delivery.searchParams.set('source', source); return delivery.toString();
  } catch { return source; }
}
