import {mediaDatePlan, mediaDatePatches, patchMediaBytes, type MediaDatePlan} from '../../../src/lib/mediaDownloadDate.ts';
const MAX_METADATA = 16 * 1024 * 1024;
/** Read only bounded metadata ranges; media payloads, including 2 GB videos, remain streamed. */
export async function dateCopyResponse(upstream: Response, source: URL, mime: string, offsetMinutes: number, signal: AbortSignal, now = Date.now()): Promise<Response> {
  if (!upstream.body) return upstream;
  mime = mime.split(';')[0].toLowerCase().replace('image/jpg', 'image/jpeg');
  let retainedBytes = 0;
  const windows: {start: number; bytes: Uint8Array}[] = [];
  async function read(start: number, length: number): Promise<Uint8Array> {
    if (length > MAX_METADATA || start < 0 || !Number.isSafeInteger(start)) throw Error('Unsupported metadata range');
    const cached = windows.find(w => start >= w.start && start + length <= w.start + w.bytes.length);
    if (cached) return cached.bytes.subarray(start - cached.start, start - cached.start + length);
    if (retainedBytes + length > MAX_METADATA * 2) throw Error('Metadata budget exceeded');
    const response = await fetch(source, {headers: {'Accept-Encoding': 'identity', Range: `bytes=${start}-${start + length - 1}`}, redirect: 'error', signal});
    if (!response.ok || !response.body) throw Error('Metadata unavailable');
    const range = response.headers.get('content-range')?.match(/^bytes (\d+)-(\d+)\/(\d+)$/);
    if (response.status === 206 && (!range || Number(range[1]) !== start)) { await response.body.cancel(); throw Error('Invalid metadata range'); }
    if (response.status !== 206 && start !== 0) { await response.body.cancel(); throw Error('Metadata seeking unsupported'); }
    const reader = response.body.getReader(), parts: Uint8Array[] = []; let size = 0;
    try { while (size < length) { const next = await reader.read(); if (next.done) break; const part = next.value.subarray(0, length - size); parts.push(part); size += part.length; } } finally { await reader.cancel(); reader.releaseLock(); }
    const bytes = new Uint8Array(size); let at = 0; for (const part of parts) { bytes.set(part, at); at += part.length; }
    retainedBytes += bytes.length; windows.push({start, bytes}); return bytes;
  }
  const fullSize = Number(upstream.headers.get('content-range')?.split('/')[1] || upstream.headers.get('content-length'));
  let plan: MediaDatePlan = {fields: [], pngChunks: []};
  if (mime === 'image/jpeg') plan = mediaDatePlan(await read(0, 262144), mime);
  else if (['video/webm','audio/webm','video/x-matroska'].includes(mime)) plan = mediaDatePlan(await read(0, 262144), mime);
  else if (mime === 'image/png') {
    if (!Number.isFinite(fullSize) || fullSize < 8) throw Error('PNG length unavailable');
    for (let position = 8, count = 0; position + 12 <= fullSize && count++ < 10000;) {
      const header = await read(position, 8); if (header.length < 8) break;
      const length = new DataView(header.buffer, header.byteOffset, header.byteLength).getUint32(0), type = String.fromCharCode(...header.subarray(4, 8));
      if (position + length + 12 > fullSize) throw Error('Invalid PNG metadata');
      if (['eXIf', 'tIME', 'iTXt', 'tEXt'].includes(type) && length <= 262144) {
        const chunk = await read(position, length + 12), fixture = new Uint8Array(chunk.length + 8); fixture.set(chunk, 8);
        const part = mediaDatePlan(fixture, mime, position - 8); plan.fields.push(...part.fields); plan.pngChunks.push(...part.pngChunks);
      }
      if (type === 'IEND') break; position += length + 12;
    }
  } else if (['video/mp4', 'video/quicktime', 'audio/mp4', 'audio/x-m4a'].includes(mime)) {
    if (!Number.isFinite(fullSize) || fullSize < 8) throw Error('Video length unavailable');
    for (let position = 0, count = 0; position + 8 <= fullSize && count++ < 128;) {
      const cached = windows.find(w => position >= w.start && position + Math.min(16, fullSize - position) <= w.start + w.bytes.length);
      const header = cached ? cached.bytes.subarray(position - cached.start, Math.min(cached.bytes.length, position - cached.start + 65536)) : await read(position, Math.min(65536, fullSize - position)); if (header.length < 8) break;
      const d = new DataView(header.buffer, header.byteOffset, header.byteLength), type = String.fromCharCode(...header.subarray(4, 8)); let length = d.getUint32(0), minimum = 8;
      if (length === 1) { if (header.length < 16) throw Error('Invalid video box'); const extended = d.getBigUint64(8); if (extended > BigInt(Number.MAX_SAFE_INTEGER)) throw Error('Invalid video length'); length = Number(extended); minimum = 16; }
      if (!length) length = fullSize - position;
      if (length < minimum || position + length > fullSize) throw Error('Invalid video metadata');
      if (type === 'moov') { const part = mediaDatePlan(await read(position, length), mime, position); plan.fields.push(...part.fields); }
      position += length;
    }
  }
  const patches = mediaDatePatches(plan, now, offsetMinutes), start = Number(upstream.headers.get('content-range')?.match(/^bytes (\d+)-/)?.[1] || 0);
  let position = start;
  const stream = upstream.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({transform(bytes, controller) { controller.enqueue(patchMediaBytes(bytes, patches, position)); position += bytes.length; }}));
  const headers = new Headers(upstream.headers); headers.set('X-WW-Download-Date', new Date(now).toISOString()); headers.set('X-WW-Date-Fields', String(plan.fields.length)); headers.delete('etag'); headers.set('Last-Modified', new Date(now).toUTCString());
  return new Response(stream, {status: upstream.status, headers});
}
