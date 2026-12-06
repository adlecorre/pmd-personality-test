import { describe, expect, it } from 'vitest';
import fixtures from '../../tests/fixtures/parity.json';
import { QUESTIONS_BY_ID } from './quiz-data.ts';
import { createRng } from './rng.ts';
import { followUp, leaders, pokemonFor, resolve, score, type Score } from './scoring.ts';
import type { Answer, Gender, Nature, QuestionId } from './types.ts';

const answerOf = (id: string, index: number): Answer => {
  const answer = QUESTIONS_BY_ID.get(id as QuestionId)?.answers[index];
  if (!answer) throw new Error(`No answer ${index} for ${id}`);
  return answer;
};

describe('score', () => {
  it('sums points per nature, in first-scored order', () => {
    const total = score([
      { text: 'a', pts: { Calm: 4, Bold: 2 } },
      { text: 'b', pts: { Hardy: 2, Calm: 2 } },
    ]);
    expect([...total]).toEqual([
      ['Calm', 6],
      ['Bold', 2],
      ['Hardy', 2],
    ]);
  });

  it('ignores answers that only lead to a follow-up', () => {
    expect(score([answerOf('Q043', 0)]).size).toBe(0);
  });
});

describe('followUp', () => {
  it('returns the follow-up question of a branching answer', () => {
    expect(followUp(answerOf('Q043', 0))?.id).toBe('Q051');
    expect(followUp(answerOf('Q043', 1))).toBeUndefined();
  });
});

describe('leaders and resolve', () => {
  const tie: Score = new Map<Nature, number>([
    ['Rash', 6],
    ['Calm', 2],
    ['Quiet', 6],
  ]);

  it('lists tied natures in first-scored order', () => {
    expect(leaders(tie)).toEqual(['Rash', 'Quiet']);
  });

  it('picks randomly among tied natures only', () => {
    const picked = new Set<Nature>();
    for (let seed = 0; seed < 100; seed++) picked.add(resolve(tie, 'male', createRng(seed)).nature);
    expect([...picked].sort()).toEqual(['Quiet', 'Rash']);
  });

  it('maps the nature and gender to the result grid', () => {
    const result = resolve(new Map([['Hardy', 4]]), 'female', createRng(1));
    expect(result).toEqual({ nature: 'Hardy', gender: 'female', pokemon: 'Treecko' });
    expect(pokemonFor('Hardy', 'male')).toBe('Torchic');
  });
});

describe('parity with data/quiz_engine.py', () => {
  // tests/fixtures/parity.json is produced by scripts/make_parity_fixtures.py from the
  // reference engine. Same drawn questions and answers must give the same outcome.
  it.each(fixtures.games.map((g) => [g.seed, g] as const))('game with seed %i', (_seed, game) => {
    // Replay the answers, checking follow-ups are chained exactly where Python chained them.
    const picked: Answer[] = [];
    const steps = [...game.steps];
    for (const id of game.drawn) {
      let questionId: string | undefined = id;
      while (questionId !== undefined) {
        const step = steps.shift();
        expect(step?.[0]).toBe(questionId);
        const answer = answerOf(questionId, step?.[1] as number);
        picked.push(answer);
        questionId = followUp(answer)?.id;
      }
    }
    expect(steps).toEqual([]);

    const total = score(picked);
    expect([...total]).toEqual(game.score);
    expect(leaders(total)).toEqual(game.leaders);
    expect(game.leaders).toContain(game.nature);
    expect(pokemonFor(game.nature as Nature, game.gender as Gender)).toBe(game.pokemon);
  });

  it('covers ties and the follow-up branch', () => {
    expect(fixtures.games.some((g) => g.leaders.length > 1)).toBe(true);
    expect(fixtures.games.some((g) => g.steps.some(([id]) => id === 'Q051'))).toBe(true);
  });
});
