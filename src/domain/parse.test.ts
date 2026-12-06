import { describe, expect, it } from 'vitest';
import raw from '../../data/pmd_quiz.json';
import { QuizDataError, parseQuizData } from './parse.ts';
import { DRAWABLE_QUESTIONS, QUESTIONS_BY_ID, QUIZ } from './quiz-data.ts';
import { NATURES } from './types.ts';

/** Loose, mutable view of the file, so tests can break it in ways the real types forbid. */
interface RawAnswer {
  text?: string;
  pts?: Record<string, unknown>;
  next?: string;
}
interface RawQuestion {
  id: string;
  games: string[];
  answers: RawAnswer[];
}
interface RawData {
  natures: string[];
  rules: { questions_per_quiz: number };
  questions: RawQuestion[];
  results: Record<string, Partial<Record<string, string>>>;
}

const copy = (): RawData => structuredClone(raw);

/** Question of a copy, by index or id. */
const question = (data: RawData, key: number | string): RawQuestion => {
  const found =
    typeof key === 'number' ? data.questions[key] : data.questions.find((q) => q.id === key);
  if (!found) throw new Error(`no question ${String(key)}`);
  return found;
};

const expectInvalid = (data: unknown, message: RegExp) => {
  expect(() => parseQuizData(data)).toThrow(QuizDataError);
  expect(() => parseQuizData(data)).toThrow(message);
};

describe('the real quiz data', () => {
  it('has the expected shape', () => {
    expect(QUIZ.natures).toEqual(NATURES);
    expect(QUIZ.questions).toHaveLength(171);
    expect(DRAWABLE_QUESTIONS).toHaveLength(170);
    expect(QUIZ.rules.questions_per_quiz).toBe(8);
    expect(QUIZ.rules.final_question.answers).toEqual(['male', 'female']);
  });

  it('maps every nature and gender to a Pokémon, 19 distinct in all', () => {
    const pokemon = new Set(Object.values(QUIZ.results).flatMap((row) => [row.male, row.female]));
    expect(pokemon.size).toBe(19);
  });

  it('reaches its only follow-up from Q043', () => {
    expect(QUIZ.questions.filter((q) => q.followup).map((q) => q.id)).toEqual(['Q051']);
    expect(QUESTIONS_BY_ID.get('Q043')?.answers[0]?.next).toBe('Q051');
  });

  it('keeps known quirks of the source data untouched', () => {
    // Reported to the maintainer, intentionally not "fixed" here.
    expect(QUESTIONS_BY_ID.get('Q084')?.answers[1]?.pts).toEqual({ Quirky: 3, Timid: 2 });
  });

  it('adds the missing answer of Q138 at load time, leaving the file as it is', () => {
    const fromFile = parseQuizData(raw).questions.find((q) => q.id === 'Q138');
    expect(fromFile?.answers).toHaveLength(1);
    expect(QUESTIONS_BY_ID.get('Q138')?.answers).toEqual([
      { text: 'Yes.', pts: { Lonely: 4, Relaxed: 4 } },
      { text: 'No.', pts: { Hardy: 2 } },
    ]);
  });
});

describe('parseQuizData rejects', () => {
  it('a non-object', () => {
    expectInvalid(null, /\$: expected an object/);
  });

  it('an unknown nature in points', () => {
    const data = copy();
    question(data, 0).answers[0] = { text: 'A.', pts: { Grumpy: 2 } };
    expectInvalid(data, /questions\[0\]\.answers\[0\]\.pts\.Grumpy: expected one of/);
  });

  it('non-integer points', () => {
    const data = copy();
    question(data, 0).answers[0] = { text: 'A.', pts: { Hardy: 1.5 } };
    expectInvalid(data, /expected an integer/);
  });

  it('an answer with neither points nor follow-up', () => {
    const data = copy();
    question(data, 0).answers[0] = { text: 'Nothing.' };
    expectInvalid(data, /needs points, a follow-up, or both/);
  });

  it('a question without answers', () => {
    const data = copy();
    question(data, 0).answers = [];
    expectInvalid(data, /expected at least one answer/);
  });

  it('an unknown game', () => {
    const data = copy();
    question(data, 0).games = ['XD'];
    expectInvalid(data, /games\[0\]: expected one of RBRT, EoTD, EoS/);
  });

  it('a duplicate question id', () => {
    const data = copy();
    question(data, 1).id = question(data, 0).id;
    expectInvalid(data, /duplicate id/);
  });

  it('a follow-up pointing to an unknown question', () => {
    const data = copy();
    question(data, 0).answers[0] = { text: 'Go.', next: 'Q999' };
    expectInvalid(data, /unknown question Q999/);
  });

  it('a follow-up pointing to a drawable question', () => {
    const data = copy();
    question(data, 0).answers[0] = { text: 'Go.', next: question(data, 1).id };
    expectInvalid(data, /is not marked as a follow-up/);
  });

  it('a follow-up that is never reached', () => {
    const data = copy();
    question(data, 'Q043').answers[0] = { text: 'Fight.', pts: { Brave: 4 } };
    expectInvalid(data, /Q051: follow-up is never reached/);
  });

  it('a follow-up cycle', () => {
    const data = copy();
    question(data, 'Q051').answers[0] = { text: 'Again.', next: 'Q051' };
    expectInvalid(data, /follow-up cycle/);
  });

  it('a missing result cell', () => {
    const data = copy();
    delete data.results.Quiet?.female;
    expectInvalid(data, /results\.Quiet\.female: expected a non-empty string/);
  });

  it('a missing nature in the list', () => {
    const data = copy();
    data.natures.pop();
    expectInvalid(data, /expected the 16 natures exactly once each/);
  });

  it('too few drawable questions', () => {
    const data = copy();
    data.rules.questions_per_quiz = 500;
    expectInvalid(data, /only 170 drawable questions for 500 per quiz/);
  });
});
