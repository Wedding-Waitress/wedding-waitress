// Keep native sharing bounded; large originals use the browser's streaming download manager.
export const MAX_NATIVE_SAVE_BYTES = 32 * 1024 * 1024;
export async function prepareOriginalFile(url: string, filename: string, mime: string, signal: AbortSignal): Promise<File> {
  const response = await fetch(url, {signal});
  if (!response.ok || !response.body) throw Error('DOWNLOAD_UNAVAILABLE');
  const length = Number(response.headers.get('content-length'));
  if (length > MAX_NATIVE_SAVE_BYTES) { await response.body.cancel(); throw Error('FILE_TOO_LARGE'); }
  const reader = response.body.getReader(); const chunks: BlobPart[] = []; let bytes = 0;
  try {
    while (true) {
      const {value, done} = await reader.read(); if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_NATIVE_SAVE_BYTES) { await reader.cancel(); throw Error('FILE_TOO_LARGE'); }
      chunks.push(value);
    }
    signal.throwIfAborted();
    return new File(chunks, filename, { type: response.headers.get('content-type')?.split(';')[0] || mime });
  } finally { reader.releaseLock(); }
}
