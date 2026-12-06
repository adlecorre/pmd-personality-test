import { leaders, followUp } from './scoring.ts';
import { pick, type Rng } from './rng.ts';
import { NATURES, type Nature, type Question } from './types.ts';

/**
 * Expected points per nature from one question when the answer is picked uniformly at
 * random, follow-ups included.
 */
export function expectedPoints(question: Question): Map<Nature, number> {
  const expected = new Map<Nature, number>();
  const share = 1 / question.answers.length;
  for (const answer of question.answers) {
    for (const [nature, pts] of Object.entries(answer.pts ?? {}) as [Nature, number][]) {
      expected.set(nature, (expected.get(nature) ?? 0) + pts * share);
    }
    const next = followUp(answer);
    if (next) {
      for (const [nature, pts] of expectedPoints(next)) {
        expected.set(nature, (expected.get(nature) ?? 0) + pts * share);
      }
    }
  }
  return expected;
}

/** Plays drawn questions with uniformly random answers and returns the winning nature. */
export function simulateGame(questions: readonly Question[], rng: Rng): Nature {
  const total = new Map<Nature, number>();
  for (const drawn of questions) {
    let question: Question | undefined = drawn;
    while (question) {
      const answer = pick(rng, question.answers);
      for (const [nature, pts] of Object.entries(answer.pts ?? {}) as [Nature, number][]) {
        total.set(nature, (total.get(nature) ?? 0) + pts);
      }
      question = followUp(answer);
    }
  }
  return pick(rng, leaders(total));
}

/** Share of games won by each nature, in NATURES order. */
export function natureDistribution(
  games: number,
  rng: Rng,
  draw: (rng: Rng) => readonly Question[],
): Record<Nature, number> {
  const wins = Object.fromEntries(NATURES.map((n) => [n, 0])) as Record<Nature, number>;
  for (let i = 0; i < games; i++) wins[simulateGame(draw(rng), rng)] += 1;
  for (const nature of NATURES) wins[nature] /= games;
  return wins;
}
