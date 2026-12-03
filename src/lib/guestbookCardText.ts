/// <reference lib="es2022.intl" />
/** Keep emoji/combining sequences intact when older browsers lack Intl.Segmenter. */
function legacyGraphemes(text: string) {
  const groups: string[] = []; let joinNext = false; let regionalCount = 0;
  for (const character of text) {
    const code = character.codePointAt(0)!;
    const regional = code >= 0x1f1e6 && code <= 0x1f1ff;
    const continuation = /[\p{Mark}\u200d]/u.test(character) || (code >= 0x1f3fb && code <= 0x1f3ff) || (code >= 0xe0020 && code <= 0xe007f);
    if (groups.length && (joinNext || continuation || (regional && regionalCount % 2 === 1))) groups[groups.length - 1] += character;
    else groups.push(character);
    joinNext = code === 0x200d; regionalCount = regional ? regionalCount + 1 : 0;
  }
  return groups;
}
/** Wrap whole words, falling back to grapheme boundaries for long unbroken text. */
export function wrapGuestbookText(text: string, width: number, measure: (s: string) => number): string[] {
  const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
  return text.replace(/\r\n?/g, '\n').split('\n').flatMap(paragraph => {
    if (!paragraph) return [''];
    const lines: string[] = [];
    let line = '';
    for (const token of paragraph.match(/\S+|[^\S\n]+/gu) || []) {
      if (measure(line + token) <= width) { line += token; continue; }
      if (line.trim()) { lines.push(line.trimEnd()); line = ''; }
      if (!token.trim()) continue;
      for (const segment of segmenter ? Array.from(segmenter.segment(token), value => value.segment) : legacyGraphemes(token)) {
        if (line && measure(line + segment) > width) { lines.push(line); line = ''; }
        line += segment;
      }
    }
    if (line || !lines.length) lines.push(line.trimEnd());
    return lines;
  });
}

export function guestbookEventDate(value?: string | null): string {
  if (!value) return '';
  // Parse date-only values locally, avoiding the UTC day shift in western time zones.
  const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T12:00:00` : value);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-AU', { day: '2-digit', month: 'long', year: 'numeric' });
}

