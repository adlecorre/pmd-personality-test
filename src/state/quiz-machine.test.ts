import { describe, expect, it } from 'vitest';
import { QUESTION_COUNT } from '../domain/config.ts';
import { candidates } from '../domain/every-pool.ts';
import { QUESTIONS_BY_ID } from '../domain/quiz-data.ts';
import { leaders } from '../domain/scoring.ts';
import type { QuestionId } from '../domain/types.ts';
import {
  currentQuestion,
  initialState,
  progress,
  quizReducer,
  startQuiz,
  type QuizAction,
  type QuizState,
} from './quiz-machine.ts';

const run = (state: QuizState, ...actions: QuizAction[]) => actions.reduce(quizReducer, state);
const answer = (index: number): QuizAction => ({ type: 'answer', index });

describe('quizReducer', () => {
  it('starts at home and draws the right number of questions per mode', () => {
    expect(initialState.phase).toBe('home');
    for (const mode of ['classic', 'full', 'every'] as const) {
      const state = quizReducer(initialState, { type: 'start', mode, seed: 1 });
      if (state.phase !== 'quiz') throw new Error('expected quiz');
      expect(state.drawn).toHaveLength(QUESTION_COUNT[mode]);
      expect(state.current).toBe(state.drawn[0]);
      expect(progress(state)).toEqual({ answered: 0, total: QUESTION_COUNT[mode] });
    }
  });

  it('is reproducible from the seed', () => {
    const a = quizReducer(initialState, { type: 'start', mode: 'classic', seed: 9 });
    const b = quizReducer(initialState, { type: 'start', mode: 'classic', seed: 9 });
    expect(a).toEqual(b);
  });

  it('chains a follow-up without counting it toward progress', () => {
    const drawn: QuestionId[] = ['Q043', 'Q001'];
    let state = run(startQuiz('classic', 1, drawn), answer(0)); // "Fight." -> Q051
    if (state.phase !== 'quiz') throw new Error('expected quiz');
    expect(state.current).toBe('Q051');
    expect(progress(state).answered).toBe(0);
    expect(currentQuestion(state).followup).toBe(true);

    state = run(state, answer(1)); // "Refuse." -> Brave +8
    if (state.phase !== 'quiz') throw new Error('expected quiz');
    expect(state.current).toBe('Q001');
    expect(progress(state).answered).toBe(1);
    expect(state.score.get('Brave')).toBe(8);
  });

  it('asks for the gender after the last question, then reveals the leader', () => {
    const drawn: QuestionId[] = ['Q043', 'Q138'];
    let state = run(startQuiz('classic', 3, drawn), answer(0), answer(1), answer(0));
    expect(state.phase).toBe('gender');
    state = run(state, { type: 'chooseGender', gender: 'female' });
    if (state.phase !== 'reveal') throw new Error('expected reveal');
    // Brave 8 beats Lonely 4 and Relaxed 4.
    expect(state.result).toEqual({ nature: 'Brave', gender: 'female', pokemon: 'Charmander' });
    expect(state.mode).toBe('classic');
    expect(state.score && leaders(state.score)).toEqual(['Brave']);
  });

  it('breaks ties among the leaders, reproducibly', () => {
    const drawn: QuestionId[] = ['Q138']; // Lonely 4, Relaxed 4
    const finish = (seed: number) =>
      run(startQuiz('classic', seed, drawn), answer(0), { type: 'chooseGender', gender: 'male' });
    const natures = new Set<string>();
    for (let seed = 0; seed < 40; seed++) {
      const state = finish(seed);
      if (state.phase !== 'reveal') throw new Error('expected reveal');
      natures.add(state.result.nature);
      expect(finish(seed)).toEqual(state);
    }
    expect([...natures].sort()).toEqual(['Lonely', 'Relaxed']);
  });

  it('ignores actions that do not fit the current phase', () => {
    expect(run(initialState, answer(0))).toBe(initialState);
    expect(run(initialState, { type: 'chooseGender', gender: 'male' })).toBe(initialState);
    const quiz = startQuiz('classic', 1, ['Q001']);
    expect(run(quiz, { type: 'chooseGender', gender: 'male' })).toBe(quiz);
    expect(run(quiz, answer(99))).toBe(quiz);
  });

  it('opens a shared result without a score', () => {
    const result = { nature: 'Quiet', gender: 'female', pokemon: 'Chikorita' } as const;
    expect(quizReducer(initialState, { type: 'showShared', result })).toEqual({
      phase: 'reveal',
      result,
      mode: null,
      score: null,
    });
  });

  it('goes back home from anywhere', () => {
    expect(run(startQuiz('full', 1), { type: 'home' })).toBe(initialState);
  });

  const playToReveal = (
    mode: 'classic' | 'full' | 'every',
    seed: number,
    gender: 'male' | 'female',
  ) => {
    let state = quizReducer(initialState, { type: 'start', mode, seed });
    let steps = 0;
    while (state.phase === 'quiz' && steps++ < 100) {
      const count = QUESTIONS_BY_ID.get(state.current)?.answers.length ?? 1;
      state = quizReducer(state, answer(steps % count));
    }
    return quizReducer(state, { type: 'chooseGender', gender });
  };

  it('plays a whole game to the end in every mode', () => {
    for (const mode of ['classic', 'full', 'every'] as const) {
      const state = playToReveal(mode, 42, 'male');
      expect(state.phase).toBe('reveal');
      if (state.phase === 'reveal') expect(state.result.every === undefined).toBe(mode !== 'every');
    }
  });

  it('picks the Every Pokémon result among the candidates for the nature and gender', () => {
    for (let seed = 0; seed < 20; seed++) {
      const state = playToReveal('every', seed, 'female');
      if (state.phase !== 'reveal') throw new Error('not revealed');
      const { nature, gender, every, pokemon } = state.result;
      expect(every && candidates(nature, gender)).toContain(every);
      expect(pokemon).toBe(every?.name.en);
      expect(playToReveal('every', seed, 'female')).toEqual(state);
    }
  });
});
