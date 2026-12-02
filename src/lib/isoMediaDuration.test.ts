import { Blob as NodeBlob } from 'node:buffer';
import { expect, it } from 'vitest';
import { isoMediaDuration } from './isoMediaDuration';
const box = (type: string, payload: Buffer) => {
  const header = Buffer.alloc(8); header.writeUInt32BE(payload.length + 8); header.write(type, 4);
  return Buffer.concat([header, payload]);
};
const movie = (seconds: number, version = 0) => {
  const payload = Buffer.alloc(version === 1 ? 32 : 20); payload[0] = version;
  payload.writeUInt32BE(1000, version === 1 ? 20 : 12);
  if (version === 1) payload.writeBigUInt64BE(BigInt(Math.round(seconds * 1000)), 24);
  else payload.writeUInt32BE(Math.round(seconds * 1000), 16);
  return box('moov', box('mvhd', payload));
};
it.each([0, 1])('reads movie timing without a codec decoder (version %s)', async version => {
  const file = new NodeBlob([movie(300.001, version)]) as unknown as Blob;
  expect(await isoMediaDuration(file)).toBe(300.001);
});
it('seeks over a 2 GB media payload while reading fewer than 128 metadata bytes', async () => {
  const offset = 2 * 1024 ** 3;
  const header = Buffer.alloc(16); header.writeUInt32BE(1); header.write('mdat', 4); header.writeBigUInt64BE(BigInt(offset), 8);
  const tail = movie(210); let read = 0;
  const file = { size: offset + tail.length, slice(start: number, end: number) {
    read += end - start;
    const source = start < offset ? header.subarray(start, end) : tail.subarray(start - offset, end - offset);
    return new NodeBlob([source]);
  } } as unknown as Blob;
  expect(await isoMediaDuration(file)).toBe(210);
  expect(read).toBeLessThan(128);
});
it.each([Buffer.alloc(0), box('moov', Buffer.alloc(2)), Buffer.from('malformed container')])('fails safely for unreadable timing', async bytes => {
  expect(await isoMediaDuration(new NodeBlob([bytes]) as unknown as Blob)).toBeNull();
});
