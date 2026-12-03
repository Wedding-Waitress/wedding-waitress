/** Date-only patches for exported copies. Encoded image/video payloads and stored originals are never rewritten. */
export interface MediaDatePatch { offset: number; bytes: Uint8Array }
type DateKind = 'exif' | 'offset' | 'subsecond' | 'iso' | 'qt32' | 'qt64' | 'webm' | 'pngTime';
interface DateField { offset: number; length: number; kind: DateKind; sample?: string }
interface PngDateChunk { offset: number; data: Uint8Array; crcOffset: number }
export interface MediaDatePlan { fields: DateField[]; pngChunks: PngDateChunk[] }
const text = (b: Uint8Array) => Array.from(b, n => String.fromCharCode(n)).join('');
const ascii = (s: string) => new TextEncoder().encode(s);
const typeAt = (b: Uint8Array, p: number) => text(b.subarray(p, p + 4));
const view = (b: Uint8Array) => new DataView(b.buffer, b.byteOffset, b.byteLength);
const isoDate = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}/;
function addIso(plan: MediaDatePlan, bytes: Uint8Array, start: number, end: number, base: number) {
  const sample = text(bytes.subarray(start, end));
  if (isoDate.test(sample.trim())) plan.fields.push({offset: base + start, length: end - start, kind: 'iso', sample});
}
function exifDates(bytes: Uint8Array, start: number, end: number, plan: MediaDatePlan, base: number) {
  if (end - start < 8) return;
  const endian = typeAt(bytes, start).slice(0, 2), little = endian === 'II';
  if (!little && endian !== 'MM') return;
  const d = view(bytes), u16 = (p: number) => d.getUint16(p, little), u32 = (p: number) => d.getUint32(p, little);
  if (u16(start + 2) !== 42) return;
  const visited = new Set<number>();
  function visit(relative: number) {
    const p = start + relative;
    if (!relative || p < start || p + 2 > end || visited.has(p) || visited.size >= 32) return;
    visited.add(p); const count = u16(p);
    if (count > 4096 || p + 2 + count * 12 + 4 > end) return;
    for (let n = 0; n < count; n++) {
      const entry = p + 2 + n * 12, tag = u16(entry), type = u16(entry + 2), length = u32(entry + 4);
      if (tag === 0x8769 && type === 4) visit(u32(entry + 8));
      if (type !== 2 || !length || length > 256) continue;
      const value = length <= 4 ? entry + 8 : start + u32(entry + 8);
      if (value < start || value + length > end) continue;
      if ([0x132, 0x9003, 0x9004].includes(tag) && length >= 20) plan.fields.push({offset: base + value, length: 20, kind: 'exif'});
      if ([0x9010, 0x9011, 0x9012].includes(tag) && length >= 7) plan.fields.push({offset: base + value, length: 7, kind: 'offset'});
      if ([0x9290, 0x9291, 0x9292].includes(tag) && length >= 2) plan.fields.push({offset: base + value, length, kind: 'subsecond'});
    }
    visit(u32(p + 2 + count * 12));
  }
  visit(u32(start + 4));
}
function xmpDates(bytes: Uint8Array, start: number, end: number, plan: MediaDatePlan, base: number) {
  const s = text(bytes.subarray(start, end));
  const key = '(?:xmp:CreateDate|xmp:ModifyDate|xmp:MetadataDate|exif:DateTimeOriginal|exif:DateTimeDigitized|photoshop:DateCreated)';
  for (const re of [new RegExp('('+key+'\\s*=\\s*["\\x27])([^"\\x27]+)', 'g'), new RegExp('(<'+key+'>)([^<]+)', 'g')]) {
    for (const match of s.matchAll(re)) if (isoDate.test(match[2])) plan.fields.push({offset: base + start + match.index! + match[1].length, length: match[2].length, kind: 'iso', sample: match[2]});
  }
}
export function mediaDatePlan(bytes: Uint8Array, mime: string, base = 0): MediaDatePlan {
  mime = mime.split(';')[0].toLowerCase().replace('image/jpg', 'image/jpeg');
  const plan: MediaDatePlan = {fields: [], pngChunks: []}, d = view(bytes);
  if (mime === 'image/jpeg') {
    let p = 2;
    if (bytes[0] !== 255 || bytes[1] !== 216) return plan;
    while (p + 4 <= bytes.length && bytes[p] === 255) {
      const marker = bytes[p + 1]; if (marker === 0xda || marker === 0xd9) break;
      const length = d.getUint16(p + 2), end = p + 2 + length;
      if (length < 2 || end > bytes.length) break;
      if (marker === 0xe1 && text(bytes.subarray(p + 4, p + 10)) === 'Exif\0\0') exifDates(bytes, p + 10, end, plan, base);
      else if (marker === 0xe1) xmpDates(bytes, p + 4, end, plan, base);
      p = end;
    }
  } else if (mime === 'image/png') {
    let p = 8;
    while (p + 12 <= bytes.length) {
      const size = d.getUint32(p), end = p + 12 + size;
      if (end > bytes.length) break;
      const type = typeAt(bytes, p + 4), before = plan.fields.length;
      if (type === 'eXIf') exifDates(bytes, p + 8, p + 8 + size, plan, base);
      if (type === 'tIME' && size === 7) plan.fields.push({offset: base + p + 8, length: 7, kind: 'pngTime'});
      if (['iTXt', 'tEXt'].includes(type) && size < 262144) xmpDates(bytes, p + 8, p + 8 + size, plan, base);
      if (plan.fields.length > before) plan.pngChunks.push({offset: base + p + 4, data: new Uint8Array(bytes.subarray(p + 4, p + 8 + size)), crcOffset: base + p + 8 + size});
      p = end;
    }
  } else if (['video/webm', 'audio/webm', 'video/x-matroska'].includes(mime)) {
    function vint(at: number, id: boolean) {
      if (at >= bytes.length || bytes[at] === 0) return null;
      let length = 1, mask = 128; while (!(bytes[at] & mask) && length < 8) { mask >>= 1; length++; }
      if (at + length > bytes.length || (id && length > 4)) return null;
      let value = id ? bytes[at] : bytes[at] & (mask - 1), unknown = !id && value === mask - 1; for (let n = 1; n < length; n++) { value = value * 256 + bytes[at + n]; unknown = unknown && bytes[at + n] === 255; }
      if (!unknown && !Number.isSafeInteger(value)) return null; return {length, value, unknown};
    }
    let elements = 0;
    function scanEbml(start: number, end: number, depth: number) {
      if (depth > 4) return;
      for (let p = start; p < end && elements++ < 10000;) {
        const id = vint(p, true); if (!id) break; const size = vint(p + id.length, false); if (!size) break;
        const content = p + id.length + size.length, limit = size.unknown ? end : Math.min(end, content + Number(size.value));
        if (id.value === 0x1f43b675) break;
        if (id.value === 0x4461 && !size.unknown && size.value === 8 && content + 8 <= end) plan.fields.push({offset: base + content, length: 8, kind: 'webm'});
        if (id.value === 0x18538067 || id.value === 0x1549a966) scanEbml(content, limit, depth + 1);
        if (size.unknown || content + Number(size.value) > end) break; p = content + Number(size.value);
      }
    }
    scanEbml(0, bytes.length, 0);
  } else if (['video/mp4', 'video/quicktime', 'audio/mp4', 'audio/x-m4a'].includes(mime)) {
    let boxes = 0;
    function scan(start: number, end: number, depth: number, keys = new Map<number, string>(), dateValue = false) {
      if (depth > 12) return;
      for (let p = start; p + 8 <= end && boxes++ < 50000;) {
        let size = d.getUint32(p), header = 8; const type = typeAt(bytes, p + 4);
        if (size === 1) { if (p + 16 > end) break; const n = d.getUint32(p + 8) * 4294967296 + d.getUint32(p + 12); if (!Number.isSafeInteger(n)) break; size = n; header = 16; }
        if (!size) size = end - p;
        if (size < header || p + size > end) break;
        const content = p + header, limit = p + size;
        if (['mvhd', 'tkhd', 'mdhd'].includes(type) && (bytes[content] === 0 || bytes[content] === 1)) {
          const wide = bytes[content] === 1, length = wide ? 8 : 4;
          if (content + 4 + length * 2 <= limit) for (let n = 0; n < 2; n++) plan.fields.push({offset: base + content + 4 + n * length, length, kind: wide ? 'qt64' : 'qt32'});
        }
        if (type === 'keys' && content + 8 <= limit) {
          let at = content + 8; const count = Math.min(d.getUint32(content + 4), 10000);
          for (let n = 1; n <= count && at + 8 <= limit; n++) { const len = d.getUint32(at); if (len < 8 || at + len > limit) break; keys.set(n, text(bytes.subarray(at + 8, at + len))); at += len; }
        }
        if (type === 'data' && dateValue && content + 8 <= limit) addIso(plan, bytes, content + 8, limit, base);
        const isDate = type === '\xa9day' || /(?:creationdate|creation_time|date\.created)$/.test(keys.get(d.getUint32(p + 4)) || '');
        if (['moov', 'trak', 'mdia', 'udta', 'ilst'].includes(type)) scan(content, limit, depth + 1, keys);
        else if (type === 'meta' && content + 4 <= limit) scan(content + (d.getUint32(content) === 0 ? 4 : 0), limit, depth + 1, new Map());
        else if (isDate) { scan(content, limit, depth + 1, keys, true); if (content + 4 <= limit) addIso(plan, bytes, content + 4, limit, base); }
        p = limit;
      }
    }
    scan(0, bytes.length, 0);
  }
  plan.fields = plan.fields.filter((f, i, list) => list.findIndex(x => x.offset === f.offset && x.length === f.length) === i);
  return plan;
}
function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) { crc ^= byte; for (let n = 0; n < 8; n++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1)); }
  return (crc ^ 0xffffffff) >>> 0;
}
export function mediaDatePatches(plan: MediaDatePlan, timestamp = Date.now(), offsetMinutes = -new Date(timestamp).getTimezoneOffset()): MediaDatePatch[] {
  if (!Number.isFinite(timestamp) || !Number.isInteger(offsetMinutes) || Math.abs(offsetMinutes) > 840) throw Error('Invalid export date');
  const utc = new Date(timestamp).toISOString(), local = new Date(timestamp + offsetMinutes * 60000).toISOString(), sign = offsetMinutes < 0 ? '-' : '+', offset = sign + String(Math.floor(Math.abs(offsetMinutes) / 60)).padStart(2, '0') + ':' + String(Math.abs(offsetMinutes) % 60).padStart(2, '0');
  const patches = plan.fields.map(field => {
    const bytes = new Uint8Array(field.length), d = view(bytes);
    if (field.kind === 'exif') bytes.set(ascii(local.slice(0, 19).replace(/-/g, ':').replace('T', ' ')));
    else if (field.kind === 'offset') bytes.set(ascii(offset));
    else if (field.kind === 'subsecond') bytes.set(ascii(String(new Date(timestamp).getUTCMilliseconds()).padStart(3, '0').padEnd(field.length - 1, '0').slice(0, field.length - 1)));
    else if (field.kind === 'qt32') { const seconds = Math.floor(timestamp / 1000) + 2082844800; if (seconds < 0 || seconds > 0xffffffff) throw Error('Export date exceeds video timestamp'); d.setUint32(0, seconds); }
    else if (field.kind === 'qt64') { const seconds = Math.floor(timestamp / 1000) + 2082844800; d.setUint32(0, Math.floor(seconds / 4294967296)); d.setUint32(4, seconds >>> 0); }
    else if (field.kind === 'webm') {
      const millis = Math.trunc(timestamp) - 978307200000, magnitude = Math.abs(millis), upper = Math.floor(magnitude / 4294967296), product = (magnitude - upper * 4294967296) * 1000000;
      let high = upper * 1000000 + Math.floor(product / 4294967296), low = product >>> 0;
      if (millis < 0) { low = (~low + 1) >>> 0; high = (~high + (low === 0 ? 1 : 0)) >>> 0; }
      d.setUint32(0, high); d.setUint32(4, low);
    }
    else if (field.kind === 'pngTime') { const date = new Date(timestamp); d.setUint16(0, date.getUTCFullYear()); bytes.set([date.getUTCMonth() + 1, date.getUTCDate(), date.getUTCHours(), date.getUTCMinutes(), date.getUTCSeconds()], 2); }
    else if (field.kind === 'iso') {
      const sample = field.sample || '', zulu = /Z\0*$/.test(sample), zone = zulu ? 'Z' : /[+-]\d{2}:\d{2}/.test(sample) ? offset : offset.replace(':', ''), fraction = sample.match(/\.(\d+)/)?.[1].length || 0;
      let value = (zulu ? utc : local).slice(0, 19).replace('T', sample[10] === ' ' ? ' ' : 'T');
      if (fraction) value += '.' + utc.slice(20, 23).padEnd(fraction, '0').slice(0, fraction);
      if (zulu || /[+-]\d{4}/.test(sample) || /[+-]\d{2}:\d{2}/.test(sample)) value += zone;
      if (value.length > bytes.length) throw Error('Export date cannot fit metadata field'); bytes.set(ascii(value));
    }
    return {offset: field.offset, bytes};
  });
  for (const chunk of plan.pngChunks) {
    const changed = new Uint8Array(chunk.data);
    for (const patch of patches) if (patch.offset >= chunk.offset && patch.offset + patch.bytes.length <= chunk.offset + changed.length) changed.set(patch.bytes, patch.offset - chunk.offset);
    const bytes = new Uint8Array(4); view(bytes).setUint32(0, crc32(changed)); patches.push({offset: chunk.crcOffset, bytes});
  }
  return patches.sort((a, b) => a.offset - b.offset);
}
export function patchMediaBytes(bytes: Uint8Array, patches: MediaDatePatch[], start = 0): Uint8Array {
  const relevant = patches.filter(p => p.offset < start + bytes.length && p.offset + p.bytes.length > start);
  if (!relevant.length) return bytes;
  const output = new Uint8Array(bytes);
  for (const p of relevant) { const from = Math.max(start, p.offset), end = Math.min(start + bytes.length, p.offset + p.bytes.length); output.set(p.bytes.subarray(from - p.offset, end - p.offset), from - start); }
  return output;
}
const filePlans = new WeakMap<File, MediaDatePlan>();
export function registerMediaDatePlan(file: File, bytes: Uint8Array) { filePlans.set(file, mediaDatePlan(bytes, file.type)); }
/** Synchronous on the original tap; Blob slices retain original encoded media without re-encoding. */
export function datedDownloadFile(file: File, timestamp = Date.now()): File {
  const plan = filePlans.get(file), patches = plan ? mediaDatePatches(plan, timestamp) : [];
  const parts: BlobPart[] = []; let p = 0;
  for (const patch of patches) { if (patch.offset < p) throw Error('Overlapping export metadata'); parts.push(file.slice(p, patch.offset), patch.bytes); p = patch.offset + patch.bytes.length; }
  parts.push(file.slice(p));
  return new File(parts, file.name, {type: file.type, lastModified: timestamp});
}
