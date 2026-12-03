import {dateCopyResponse} from './_shared/date-copy-response.ts';
// A same-site original-media response for native browser saving. Existing Storage grants remain authoritative.
const storageHost = 'xytxkidpourwdbzzwcdp.supabase.co';
const headers = {'Cache-Control': 'private, no-store', 'Netlify-CDN-Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff'};
export default async function galleryOriginal(request: Request) {
  if (!['GET', 'HEAD'].includes(request.method)) return new Response(null, {status: 405, headers});
  const input = new URL(request.url);
  try {
    const source = new URL(input.searchParams.get('source') || '');
    if (source.protocol !== 'https:' || source.hostname !== storageHost || source.port || source.username || source.password || !((source.pathname.startsWith('/storage/v1/object/sign/event-media/') && source.searchParams.get('token')) || (source.pathname === '/functions/v1/video-wishes-media' && source.searchParams.get('access')))) return new Response(null, {status: 403, headers});
    source.searchParams.delete('download');
    const range = request.headers.get('range');
    if (range && !/^bytes=\d*-\d*$/.test(range)) return new Response(null, {status: 416, headers});
    let upstream = await fetch(source, {method: request.method, redirect: 'error', headers: {...(range ? {Range: range} : {}), ...(input.searchParams.get('copy-date') === 'now' ? {'Accept-Encoding':'identity'} : {})}, signal: request.signal});
    if (![200, 206].includes(upstream.status)) { await upstream.body?.cancel(); return new Response(null, {status: upstream.status === 404 ? 404 : 403, headers}); }
    const type = upstream.headers.get('content-type')?.split(';')[0].trim().toLowerCase() || '';
    if (!/^(image|audio|video)\/[a-z0-9.+-]+$/.test(type) || type === 'image/svg+xml') { await upstream.body?.cancel(); return new Response(null, {status: 415, headers}); }
    if (input.searchParams.get('copy-date') === 'now' && request.method === 'GET') {
      const offset = Number(input.searchParams.get('tz') || '0');
      if (!Number.isInteger(offset) || Math.abs(offset) > 840) { await upstream.body?.cancel(); return new Response(null, {status: 400, headers}); }
      try { upstream = await dateCopyResponse(upstream, source, type, offset, request.signal); } catch { await upstream.body?.cancel(); return new Response(null, {status: 422, headers}); }
    }
    const filename = decodeURIComponent(input.pathname.split('/').pop() || 'original').replace(/[^a-zA-Z0-9._-]/g, '-').slice(0,180) || 'original';
    const output = new Headers(headers); output.set('Content-Type', type);
    output.set('Content-Disposition', (input.searchParams.has('download') ? 'attachment' : 'inline') + '; filename="' + filename + '"');
    for (const name of ['Content-Length', 'Content-Range', 'Accept-Ranges', 'Last-Modified', 'X-WW-Download-Date', 'X-WW-Date-Fields']) { if (name === 'Content-Length' && upstream.headers.has('content-encoding')) continue; const value = upstream.headers.get(name); if (value) output.set(name, value); }
    return new Response(request.method === 'HEAD' ? null : upstream.body, {status: upstream.status, headers: output});
  } catch { return new Response(null, {status: 403, headers}); }
}
export const config = {path: '/gallery-original/*'};
