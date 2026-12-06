/**
 * Calibrates the per-question draw weights that balance how often each nature wins.
 *
 * Why: with a uniform draw and random answers, natures with few or small points
 * (Quiet: 74 points in the whole file, mostly +2) rarely win, and the gap grows with
 * the number of questions. Weighting the draw fixes it without touching the data.
 *
 * How: start from equal weights, simulate games with random answers, then nudge every
 * question's weight up or down depending on whether the natures it feeds win too
 * rarely or too often (multiplicative weights). Repeat until the distribution is flat.
 * Weights are clamped so that every question stays reasonably likely to appear.
 *
 * Usage: npm run calibrate  ->  src/domain/draw-weights.json
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { QUESTION_COUNT } from '../src/domain/config.ts';
import { drawWeighted, type DrawWeights } from '../src/domain/draw.ts';
import { DRAWABLE_QUESTIONS } from '../src/domain/quiz-data.ts';
import { createRng } from '../src/domain/rng.ts';
import { expectedPoints, natureDistribution } from '../src/domain/simulate.ts';
import { NATURES } from '../src/domain/types.ts';

const ITERATIONS = 40;
const GAMES_PER_ITERATION = 20_000;
const LEARNING_RATE = 0.6;
const MIN_WEIGHT = 0.25;
const MAX_WEIGHT = 8;
const SEED = 1;
const OUT = fileURLToPath(new URL('../src/domain/draw-weights.json', import.meta.url));

const TARGET = 1 / NATURES.length;

/** For each question, the share of its expected points going to each nature. */
const shares = DRAWABLE_QUESTIONS.map((question) => {
  const expected = expectedPoints(question);
  const total = [...expected.values()].reduce((a, b) => a + b, 0);
  return [...expected].map(([nature, pts]) => [nature, pts / total] as const);
});

function calibrate(count: number): DrawWeights {
  let weights = DRAWABLE_QUESTIONS.map(() => 1);
  for (let iteration = 0; iteration < ITERATIONS; iteration++) {
    const table = toTable(weights);
    const rng = createRng(SEED * 1000 + iteration);
    const freq = natureDistribution(GAMES_PER_ITERATION, rng, (r) => drawWeighted(count, r, table));
    // Positive gain for natures that win too rarely, negative for those that win too often.
    const gain = Object.fromEntries(
      NATURES.map((n) => [n, Math.log(TARGET / Math.max(freq[n], 1e-4))]),
    );
    weights = weights.map((w, i) => {
      const push = (shares[i] ?? []).reduce((sum, [n, share]) => sum + share * (gain[n] ?? 0), 0);
      return w * Math.exp(LEARNING_RATE * push);
    });
    const mean = weights.reduce((a, b) => a + b, 0) / weights.length;
    weights = weights.map((w) => Math.min(MAX_WEIGHT, Math.max(MIN_WEIGHT, w / mean)));
    const values = Object.values(freq);
    console.log(
      `  [${String(count).padStart(2)} questions] iteration ${String(iteration + 1).padStart(2)}: ` +
        `max/min ${(Math.max(...values) / Math.min(...values)).toFixed(2)}`,
    );
  }
  return toTable(weights);
}

function toTable(weights: readonly number[]): DrawWeights {
  return Object.fromEntries(
    DRAWABLE_QUESTIONS.map((q, i) => [q.id, Math.round((weights[i] ?? 1) * 1000) / 1000]),
  );
}

const counts = [...new Set(Object.values(QUESTION_COUNT))];
const output = {
  generatedBy: 'scripts/calibrate-weights.ts',
  settings: { ITERATIONS, GAMES_PER_ITERATION, LEARNING_RATE, MIN_WEIGHT, MAX_WEIGHT, SEED },
  weights: Object.fromEntries(counts.map((count) => [String(count), calibrate(count)])),
};
writeFileSync(OUT, `${JSON.stringify(output, null, 2)}\n`);
console.log(`Wrote ${OUT}`);
