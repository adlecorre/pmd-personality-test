import { drawQuestions } from '../domain/balanced.ts';
import { QUESTION_COUNT, type QuizMode } from '../domain/config.ts';
import { QUESTIONS_BY_ID } from '../domain/quiz-data.ts';
import { pickEvery } from '../domain/every-pool.ts';
import { createRng, type Rng } from '../domain/rng.ts';
import { addAnswer, followUp, resolve, type QuizResult, type Score } from '../domain/scoring.ts';
import type { Gender, Question, QuestionId } from '../domain/types.ts';

/**
 * The quiz as an explicit state machine: home -> quiz -> gender -> reveal.
 * The reducer is pure: all randomness comes from the seed stored in the state, so a
 * game is fully reproducible from its seed and answers.
 */
export type QuizState =
  | { readonly phase: 'home' }
  | {
      readonly phase: 'quiz';
      readonly mode: QuizMode;
      readonly seed: number;
      /** Questions drawn for this game (follow-ups excluded). */
      readonly drawn: readonly QuestionId[];
      /** Index in `drawn` of the question being answered, or of its follow-up's parent. */
      readonly position: number;
      /** Question on screen: `drawn[position]` or one of its follow-ups. */
      readonly current: QuestionId;
      readonly score: Score;
    }
  | {
      readonly phase: 'gender';
      readonly mode: QuizMode;
      readonly seed: number;
      readonly score: Score;
    }
  | {
      readonly phase: 'reveal';
      readonly result: QuizResult;
      /** Null when the result was opened from a shared link. */
      readonly mode: QuizMode | null;
      /** Null when the result was opened from a shared link. */
      readonly score: Score | null;
    };

export type QuizAction =
  | { readonly type: 'start'; readonly mode: QuizMode; readonly seed: number }
  | { readonly type: 'answer'; readonly index: number }
  | { readonly type: 'chooseGender'; readonly gender: Gender }
  | { readonly type: 'showShared'; readonly result: QuizResult }
  | { readonly type: 'home' };

export const initialState: QuizState = { phase: 'home' };

/** Separate stream for tie-breaking, so it does not depend on how many draws happened. */
const TIE_STREAM = 0x9e3779b9;

/** A fresh game. `drawn` overrides the random draw (tests, replays). */
export function startQuiz(
  mode: QuizMode,
  seed: number,
  drawn: readonly QuestionId[] = drawQuestions(QUESTION_COUNT[mode], createRng(seed)).map(
    (q) => q.id,
  ),
): QuizState {
  const first = drawn[0];
  if (first === undefined) throw new RangeError('A quiz needs at least one question');
  return { phase: 'quiz', mode, seed, drawn, position: 0, current: first, score: new Map() };
}

export function quizReducer(state: QuizState, action: QuizAction): QuizState {
  switch (action.type) {
    case 'start':
      return startQuiz(action.mode, action.seed);

    case 'home':
      return initialState;

    case 'showShared':
      return { phase: 'reveal', result: action.result, mode: null, score: null };

    case 'answer': {
      if (state.phase !== 'quiz') return state;
      const answer = currentQuestion(state).answers[action.index];
      if (!answer) return state;
      const score = addAnswer(state.score, answer);
      const next = followUp(answer);
      if (next) return { ...state, current: next.id, score };
      const position = state.position + 1;
      const upcoming = state.drawn[position];
      if (upcoming !== undefined) return { ...state, position, current: upcoming, score };
      return { phase: 'gender', mode: state.mode, seed: state.seed, score };
    }

    case 'chooseGender': {
      if (state.phase !== 'gender') return state;
      return {
        phase: 'reveal',
        result: finalResult(
          state.mode,
          state.score,
          action.gender,
          createRng(state.seed ^ TIE_STREAM),
        ),
        mode: state.mode,
        score: state.score,
      };
    }
  }
}

/**
 * The nature (random among ties) and the Pokémon: from the results grid, or, in the Every
 * Pokémon mode, picked from the pool with the same random stream, after the tie-break.
 */
function finalResult(mode: QuizMode, score: Score, gender: Gender, rng: Rng): QuizResult {
  const result = resolve(score, gender, rng);
  if (mode !== 'every') return result;
  const every = pickEvery(result.nature, gender, rng);
  return { ...result, pokemon: every.name.en, every };
}

/** The question on screen during the quiz phase. */
export function currentQuestion(state: Extract<QuizState, { phase: 'quiz' }>): Question {
  const question = QUESTIONS_BY_ID.get(state.current);
  if (!question) throw new Error(`Unknown question ${state.current}`);
  return question;
}

/** Progress through the drawn questions; follow-ups do not count. */
export function progress(state: Extract<QuizState, { phase: 'quiz' }>): {
  answered: number;
  total: number;
} {
  return { answered: state.position, total: state.drawn.length };
}
