import { describe, expect, it } from 'vitest';
import { drawUniform, drawWeighted } from './draw.ts';
import { DRAWABLE_QUESTIONS } from './quiz-data.ts';
import { createRng } from './rng.ts';

describe.each([
  ['drawUniform', (n: number, seed: number) => drawUniform(n, createRng(seed))],
  ['drawWeighted', (n: number, seed: number) => drawWeighted(n, createRng(seed), { Q001: 5 })],
])('%s', (_name, draw) => {
  it('draws n distinct questions and never a follow-up', () => {
    for (let seed = 0; seed < 50; seed++) {
      const drawn = draw(24, seed);
      expect(drawn).toHaveLength(24);
      expect(new Set(drawn.map((q) => q.id)).size).toBe(24);
      expect(drawn.some((q) => q.followup)).toBe(false);
    }
  });

  it('is reproducible from a seed', () => {
    expect(draw(8, 123)).toEqual(draw(8, 123));
    expect(draw(8, 123)).not.toEqual(draw(8, 124));
  });

  it('can draw the whole pool', () => {
    expect(draw(DRAWABLE_QUESTIONS.length, 1)).toHaveLength(DRAWABLE_QUESTIONS.length);
  });

  it('rejects impossible counts', () => {
    expect(() => draw(0, 1)).toThrow(RangeError);
    expect(() => draw(DRAWABLE_QUESTIONS.length + 1, 1)).toThrow(RangeError);
    expect(() => draw(2.5, 1)).toThrow(RangeError);
  });
});

/** How often each question id is drawn over many games. */
function frequencies(draw: (seed: number) => readonly { id: string }[], games: number) {
  const counts = new Map<string, number>();
  for (let seed = 0; seed < games; seed++) {
    for (const { id } of draw(seed)) counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return counts;
}

describe('drawUniform', () => {
  it('gives every question the same chance', () => {
    const games = 20_000;
    const counts = frequencies((seed) => drawUniform(8, createRng(seed)), games);
    const expected = (games * 8) / DRAWABLE_QUESTIONS.length; // ~941
    expect(counts.size).toBe(DRAWABLE_QUESTIONS.length);
    for (const count of counts.values()) {
      expect(count).toBeGreaterThan(expected * 0.8);
      expect(count).toBeLessThan(expected * 1.2);
    }
  });
});

describe('drawWeighted', () => {
  it('favours heavier questions in proportion', () => {
    const games = 20_000;
    const counts = frequencies((seed) => drawWeighted(1, createRng(seed), { Q001: 10 }), games);
    // P(Q001) = 10 / (10 + 169) ≈ 5.6 %, versus 0.6 % for any other question.
    expect((counts.get('Q001') ?? 0) / games).toBeCloseTo(10 / 179, 2);
  });

  it('rejects non-positive weights', () => {
    expect(() => drawWeighted(8, createRng(1), { Q001: 0 })).toThrow(/must be positive/);
    expect(() => drawWeighted(8, createRng(1), { Q001: Number.NaN })).toThrow(/must be positive/);
  });
});
