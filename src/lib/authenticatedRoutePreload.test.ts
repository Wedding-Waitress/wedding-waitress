import { describe, expect, it } from 'vitest';
import { allowSpeculativeRouteLoading } from './authenticatedRoutePreload';

describe('dashboard speculative route loading', () => {
  it('does not compete with current navigation on data-saver, slow or unknown links', () => {
    for (const connection of [
      undefined, { saveData: true, effectiveType: '4g', downlink: 30 },
      { effectiveType: '3g', downlink: 5 }, { effectiveType: '4g', downlink: 1.6 },
      { effectiveType: '4g', downlink: 10, rtt: 300 },
    ]) expect(allowSpeculativeRouteLoading(connection)).toBe(false);
  });

  it('retains idle warm-up on a known fast connection', () => {
    expect(allowSpeculativeRouteLoading({ effectiveType: '4g', downlink: 15, rtt: 60 })).toBe(true);
  });
});
