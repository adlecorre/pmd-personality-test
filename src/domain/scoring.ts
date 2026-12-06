import { QUESTIONS_BY_ID, QUIZ } from './quiz-data.ts';
import { NATURES, type Answer, type Gender, type Nature, type Question } from './types.ts';
import { pick, type Rng } from './rng.ts';
import type { EveryPokemon } from './every-pool.ts';

/**
 * Points per nature. Keys are in the order each nature first scored, like Python's
 * `Counter` in `quiz_engine.py`; that order decides how ties are listed.
 */
export type Score = ReadonlyMap<Nature, number>;

/** Adds one answer's points to a score, returning a new score. */
export function addAnswer(score: Score, answer: Answer): Score {
  const next = new Map(score);
  for (const [nature, pts] of Object.entries(answer.pts ?? {}) as [Nature, number][]) {
    next.set(nature, (next.get(nature) ?? 0) + pts);
  }
  return next;
}

/** Total score of a sequence of picked answers (follow-up answers included). */
export function score(answers: readonly Answer[]): Score {
  return answers.reduce<Score>(addAnswer, new Map());
}

/** The follow-up question triggered by an answer, if any. */
export function followUp(answer: Answer): Question | undefined {
  return answer.next === undefined ? undefined : QUESTIONS_BY_ID.get(answer.next);
}

/** Natures sharing the highest total, in first-scored order. Never empty. */
export function leaders(score: Score): Nature[] {
  if (score.size === 0) return [...NATURES]; // Unreachable with real data: every path scores.
  const best = Math.max(...score.values());
  return [...score].filter(([, pts]) => pts === best).map(([nature]) => nature);
}

export interface QuizResult {
  readonly nature: Nature;
  readonly gender: Gender;
  /** English name; from the results grid, or of `every` in the Every Pokémon mode. */
  readonly pokemon: string;
  /** The Pokémon picked from the pool, in the Every Pokémon mode only. */
  readonly every?: EveryPokemon;
}

/** The nature with the highest total (random among ties) and the matching Pokémon. */
export function resolve(score: Score, gender: Gender, rng: Rng): QuizResult {
  const nature = pick(rng, leaders(score));
  return { nature, gender, pokemon: pokemonFor(nature, gender) };
}

export function pokemonFor(nature: Nature, gender: Gender): string {
  return QUIZ.results[nature][gender];
}
