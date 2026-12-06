import { DRAWABLE_QUESTIONS } from './quiz-data.ts';
import { randomInt, type Rng } from './rng.ts';
import type { Question, QuestionId } from './types.ts';

/** Per-question draw weights, keyed by question id. Missing ids weigh 1. */
export type DrawWeights = Readonly<Record<QuestionId, number>>;

function checkCount(n: number, pool: readonly Question[]): void {
  if (!Number.isInteger(n) || n < 1 || n > pool.length) {
    throw new RangeError(`Cannot draw ${n} questions from a pool of ${pool.length}`);
  }
}

/**
 * Draws `n` distinct questions uniformly, like the original games and `quiz_engine.py`.
 * Follow-ups are excluded: they are only reached through an answer's `next`.
 */
export function drawUniform(
  n: number,
  rng: Rng,
  pool: readonly Question[] = DRAWABLE_QUESTIONS,
): Question[] {
  checkCount(n, pool);
  // Partial Fisher-Yates shuffle: the first n slots end up a uniform sample.
  const items = [...pool];
  for (let i = 0; i < n; i++) {
    const j = i + randomInt(rng, items.length - i);
    [items[i], items[j]] = [items[j] as Question, items[i] as Question];
  }
  return items.slice(0, n);
}

/**
 * Draws `n` distinct questions where each question's chance is proportional to its weight
 * (Efraimidis-Spirakis weighted sampling without replacement: every question gets the key
 * u^(1/w) and the n largest keys win). Every question with a positive weight stays possible.
 */
export function drawWeighted(
  n: number,
  rng: Rng,
  weights: DrawWeights,
  pool: readonly Question[] = DRAWABLE_QUESTIONS,
): Question[] {
  checkCount(n, pool);
  return pool
    .map((question) => {
      const weight = weights[question.id] ?? 1;
      if (!(weight > 0)) throw new RangeError(`Weight of ${question.id} must be positive`);
      // log(u) / w orders the same way as u^(1/w), without underflow. 1 - rng() is in (0, 1].
      return { question, key: Math.log(1 - rng()) / weight };
    })
    .sort((a, b) => b.key - a.key)
    .slice(0, n)
    .map(({ question }) => question);
}
