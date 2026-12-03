import {registerMediaDatePlan} from './mediaDownloadDate';
// Keep native sharing bounded; large originals use the browser's streaming download manager.
export const MAX_NATIVE_SAVE_BYTES = 32 * 1024 * 1024;
export async function prepareOriginalFile(url: string, filename: string, mime: string, signal: AbortSignal): Promise<File> {
  const response = await fetch(url, {signal});
  if (!response.ok || !response.body) throw Error('DOWNLOAD_UNAVAILABLE');
  const length = Number(response.headers.get('content-length'));
  if (length > MAX_NATIVE_SAVE_BYTES) { await response.body.cancel(); throw Error('FILE_TOO_LARGE'); }
  const reader = response.body.getReader(); const chunks: BlobPart[] = []; let bytes = 0;
  const prefix = new Uint8Array(12); let prefixLength = 0;
  try {
    while (true) {
      const {value, done} = await reader.read(); if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_NATIVE_SAVE_BYTES) { await reader.cancel(); throw Error('FILE_TOO_LARGE'); }
      const take = Math.min(value.byteLength, prefix.length - prefixLength);
      if (take > 0) { prefix.set(value.subarray(0, take), prefixLength); prefixLength += take; }
      chunks.push(value);
    }
    if (signal.aborted) throw signal.reason || new DOMException('Aborted', 'AbortError');
    if (!bytes) throw Error('DOWNLOAD_EMPTY');
    const receivedType = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
    const type = (!receivedType || receivedType === 'application/octet-stream' ? mime : receivedType).replace('image/jpg','image/jpeg');
    if (mime.startsWith('image/') && !type.startsWith('image/')) throw Error('INVALID_IMAGE');
    if (type === 'image/jpeg' && !(prefix[0] === 255 && prefix[1] === 216 && prefix[2] === 255)) throw Error('INVALID_IMAGE');
    if (type === 'image/png' && ![137,80,78,71,13,10,26,10].every((byte,index) => prefix[index] === byte)) throw Error('INVALID_IMAGE');
    // A Blob-backed File follows the native file-sharing path without re-encoding any pixels.
    const original = new Blob(chunks, {type});
    const file = new File([original], filename, {type, lastModified: Date.now()});
    const metadata = new Uint8Array(bytes); let at = 0; for (const part of chunks as Uint8Array[]) { metadata.set(part, at); at += part.length; }
    registerMediaDatePlan(file, metadata);
    return file;
  } finally { reader.releaseLock(); }
}
