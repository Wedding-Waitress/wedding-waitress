const calendarDateTime = (date: string | null | undefined): Date | null => {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const calendar = new Date(date + 'T00:00:00.000Z');
  return Number.isFinite(calendar.getTime()) && calendar.toISOString().slice(0, 10) === date ? calendar : null;
};

// Format a calendar day without moving it to the visitor's local timezone.
export function formatGuestEventDate(date: string | null | undefined): string | null {
  const day = calendarDateTime(date);
  if (!day) return null;
  const dayOfMonth = day.getUTCDate();
  const suffix = [11, 12, 13].includes(dayOfMonth) ? 'th' : ['st', 'nd', 'rd'][(dayOfMonth % 10) - 1] || 'th';
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'long', month: 'long', year: 'numeric' }).formatToParts(day);
  const part = (type: string) => parts.find(entry => entry.type === type)?.value;
  return part('weekday') + ' ' + dayOfMonth + suffix + ' ' + part('month') + ' ' + part('year');
}

// Resolve the venue's displayed calendar date and wall time to an actual instant.
// Check offsets on both sides of the date for DST transitions. If a repeated
// wall time resolves twice, use the earlier occurrence; a nonexistent time
// must not show a misleading countdown.
export function guestEventStart(date: string | null | undefined, time: string | null | undefined, timeZone: string): number | null {
  const day = calendarDateTime(date);
  const clock = /^(\d{1,2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?$/.exec(time || '00:00');
  if (!day || !clock) return null;
  const [hour, minute, second] = [Number(clock[1]), Number(clock[2]), Number(clock[3] || 0)];
  if (hour > 23 || minute > 59 || second > 59) return null;
  const wallTime = day.getTime() + (hour * 3600 + minute * 60 + second) * 1000;
  try {
    const formatter = new Intl.DateTimeFormat('en-GB', {
      timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit',
      minute: '2-digit', second: '2-digit', hourCycle: 'h23',
    });
    const localAsUtc = (timestamp: number) => {
      const parts = formatter.formatToParts(timestamp);
      const part = (type: string) => parts.find(entry => entry.type === type)?.value;
      return Date.parse(part('year') + '-' + part('month') + '-' + part('day') + 'T' +
        part('hour') + ':' + part('minute') + ':' + part('second') + 'Z');
    };
    const offsets = new Set([-86400000, 0, 86400000].map(step => localAsUtc(wallTime + step) - (wallTime + step)));
    const matches = [...offsets].filter(Number.isFinite).map(offset => wallTime - offset).filter(instant => localAsUtc(instant) === wallTime);
    return matches.length ? Math.min(...matches) : null;
  } catch {
    return null;
  }
}
