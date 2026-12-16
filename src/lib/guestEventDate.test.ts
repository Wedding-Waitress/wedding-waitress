import { describe, expect, it } from 'vitest';
import { formatGuestEventDate, guestEventStart } from './guestEventDate';

describe('guest invitation calendar', () => {
  it('does not give missing or invalid dates an epoch label or countdown', () => {
    for (const date of [null, '', '2027-02-30', '2027-1-21']) {
      expect(formatGuestEventDate(date)).toBeNull();
      expect(guestEventStart(date, '15:30:00', 'Australia/Melbourne')).toBeNull();
    }
  });
  it('renders the event calendar day with the same approved format in every visitor timezone', () => {
    expect(formatGuestEventDate('2027-01-21')).toBe('Thursday 21st January 2027');
    expect(formatGuestEventDate('2027-01-11')).toBe('Monday 11th January 2027');
  });
  it('uses the venue start instant across daylight-saving and standard time', () => {
    expect(guestEventStart('2027-01-21', '15:30:00', 'Australia/Melbourne')).toBe(Date.parse('2027-01-21T04:30:00Z'));
    expect(guestEventStart('2027-07-21', '15:30', 'Australia/Melbourne')).toBe(Date.parse('2027-07-21T05:30:00Z'));
    expect(guestEventStart('2027-01-21', undefined, 'Australia/Melbourne')).toBe(Date.parse('2027-01-20T13:00:00Z'));
    expect(guestEventStart('2027-10-03', '02:30:00', 'Australia/Melbourne')).toBeNull();
    expect(guestEventStart('2027-04-04', '02:30:00', 'Australia/Melbourne')).toBe(Date.parse('2027-04-03T15:30:00Z'));
    expect(guestEventStart('2027-01-21', '25:30:00', 'Australia/Melbourne')).toBeNull();
  });
});
