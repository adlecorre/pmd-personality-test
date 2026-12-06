import { describe, expect, it } from 'vitest';
import { createRng, pick, randomInt } from './rng.ts';

describe('createRng', () => {
  it('is deterministic for a seed', () => {
    const a = createRng(42);
    const b = createRng(42);
    expect(Array.from({ length: 5 }, a)).toEqual(Array.from({ length: 5 }, b));
  });

  it('differs between seeds', () => {
    expect(createRng(1)()).not.toBe(createRng(2)());
  });

  it('stays in [0, 1) and is roughly uniform', () => {
    const rng = createRng(7);
    const buckets = new Array<number>(10).fill(0);
    for (let i = 0; i < 100_000; i++) {
      const x = rng();
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
      const bucket = Math.floor(x * 10);
      buckets[bucket] = (buckets[bucket] ?? 0) + 1;
    }
    for (const count of buckets) expect(count).toBeGreaterThan(9_500);
  });
});

describe('randomInt and pick', () => {
  it('cover the whole range', () => {
    const rng = createRng(3);
    const seen = new Set(Array.from({ length: 200 }, () => randomInt(rng, 4)));
    expect([...seen].sort()).toEqual([0, 1, 2, 3]);
  });

  it('pick refuses an empty list', () => {
    expect(() => pick(createRng(1), [])).toThrow(RangeError);
  });
});
