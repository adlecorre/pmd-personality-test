import { describe, expect, it } from 'vitest';
import { CYCLE_SECONDS, PALETTE, paletteAt } from './palette.ts';

describe('paletteAt', () => {
  it('starts on the first sample and loops', () => {
    const first = (PALETTE[0] ?? []).map((c) => c / 255);
    expect(paletteAt(0)).toEqual(first);
    paletteAt(CYCLE_SECONDS).forEach((c, i) => {
      expect(c).toBeCloseTo(first[i] ?? NaN);
    });
  });

  it('blends between samples and stays in [0, 1]', () => {
    for (let t = -3; t < 20; t += 0.37) {
      for (const c of paletteAt(t)) {
        expect(c).toBeGreaterThanOrEqual(0);
        expect(c).toBeLessThanOrEqual(1);
      }
    }
  });
});
