import { describe, expect, it } from 'vitest';
import { DRAW_WEIGHTS, drawQuestions } from './balanced.ts';
import { QUESTION_COUNT } from './config.ts';
import { drawUniform } from './draw.ts';
import { DRAWABLE_QUESTIONS } from './quiz-data.ts';
import { createRng } from './rng.ts';
import { natureDistribution } from './simulate.ts';
import type { Nature } from './types.ts';

/** Acceptance thresholds agreed for the balanced draw (ideal share: 1/16 = 6.25 %). */
const MAX_RATIO = 1.35;
const MIN_SHARE = 0.05;
const GAMES = 10_000;
/** Different from the seeds used by the calibration, so this is an out-of-sample check. */
const SEED = 2026;

const spread = (dist: Record<Nature, number>) => {
  const shares = Object.values(dist);
  return { min: Math.min(...shares), ratio: Math.max(...shares) / Math.min(...shares) };
};

describe('calibrated weights', () => {
  it('exist for every quiz mode', () => {
    for (const count of Object.values(QUESTION_COUNT)) {
      expect(DRAW_WEIGHTS[String(count)], `weights for ${count} questions`).toBeDefined();
    }
  });

  it('cover exactly the drawable questions, with bounded positive weights', () => {
    const ids = DRAWABLE_QUESTIONS.map((q) => q.id).sort();
    for (const weights of Object.values(DRAW_WEIGHTS)) {
      expect(Object.keys(weights).sort()).toEqual(ids);
      for (const w of Object.values(weights)) {
        expect(w).toBeGreaterThanOrEqual(0.25);
        expect(w).toBeLessThanOrEqual(8);
      }
    }
  });

  it('refuse an uncalibrated question count', () => {
    expect(() => drawQuestions(9, createRng(1))).toThrow(/npm run calibrate/);
  });
});

describe('nature balance over 10,000 games with random answers', () => {
  it('is poor with a uniform draw (the problem being solved)', () => {
    const dist = natureDistribution(GAMES, createRng(SEED), (rng) =>
      drawUniform(QUESTION_COUNT.classic, rng),
    );
    expect(spread(dist).ratio).toBeGreaterThan(3);
    expect(dist.Quiet).toBeLessThan(0.03);
  });

  it.each(Object.entries(QUESTION_COUNT))(
    '%s mode: max/min ≤ 1.35 and every nature ≥ 5 %%',
    (_mode, count) => {
      const dist = natureDistribution(GAMES, createRng(SEED), (rng) => drawQuestions(count, rng));
      const { min, ratio } = spread(dist);
      expect(ratio).toBeLessThanOrEqual(MAX_RATIO);
      expect(min).toBeGreaterThanOrEqual(MIN_SHARE);
    },
  );

  it('still varies the questions: every question can appear', () => {
    const seen = new Set<string>();
    const rng = createRng(SEED);
    for (let i = 0; i < 2_000; i++)
      for (const q of drawQuestions(QUESTION_COUNT.classic, rng)) seen.add(q.id);
    expect(seen.size).toBe(DRAWABLE_QUESTIONS.length);
  });
});
