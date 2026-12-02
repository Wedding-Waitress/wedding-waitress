/** Read MP4/MOV movie timing without decoding HEVC or loading the media payload. */
export async function isoMediaDuration(file: Blob): Promise<number | null> {
  const bytes = async (start: number, length: number) => {
    const part = file.slice(start, start + length);
    if (typeof part.arrayBuffer === 'function') return new DataView(await part.arrayBuffer());
    return new DataView(await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader(); reader.onerror = reject;
      reader.onload = () => resolve(reader.result as ArrayBuffer); reader.readAsArrayBuffer(part);
    }));
  };
  const box = async (offset: number, end: number) => {
    if (offset + 8 > end) return null;
    const header = await bytes(offset, Math.min(16, end - offset));
    if (header.byteLength < 8) return null;
    const type = String.fromCharCode(...Array.from({ length: 4 }, (_, i) => header.getUint8(4 + i)));
    let size = header.getUint32(0), head = 8;
    if (size === 1) {
      if (header.byteLength < 16) return null;
      const wide = header.getBigUint64(8);
      if (wide > BigInt(Number.MAX_SAFE_INTEGER)) return null;
      size = Number(wide); head = 16;
    } else if (size === 0) size = end - offset;
    if (size < head || offset + size > end) return null;
    return { type, payload: offset + head, end: offset + size };
  };
  try {
    let offset = 0;
    for (let count = 0; count < 256 && offset < file.size; count++) {
      const outer = await box(offset, file.size); if (!outer) return null;
      if (outer.type === 'moov') {
        let child = outer.payload;
        for (let count = 0; count < 256 && child < outer.end; count++) {
          const inner = await box(child, outer.end); if (!inner) return null;
          if (inner.type === 'mvhd') {
            const timing = await bytes(inner.payload, Math.min(32, inner.end - inner.payload));
            const version = timing.getUint8(0);
            if (version !== 0 && version !== 1) return null;
            if (timing.byteLength < (version === 1 ? 32 : 20)) return null;
            const scale = timing.getUint32(version === 1 ? 20 : 12);
            const ticks = version === 1 ? timing.getBigUint64(24) : BigInt(timing.getUint32(16));
            if (!scale || ticks === (version === 1 ? 0xffffffffffffffffn : 0xffffffffn)) return null;
            const seconds = Number(ticks) / scale;
            return Number.isFinite(seconds) && seconds > 0 ? seconds : null;
          }
          child = inner.end;
        }
      }
      offset = outer.end;
    }
  } catch { /* Malformed/unsupported containers fall back to browser metadata. */ }
  return null;
}
