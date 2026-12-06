import { QUIZ } from './quiz-data.ts';

export type QuizMode = 'classic' | 'full' | 'every';

/** Questions drawn per mode, follow-ups and the final gender question not included. */
export const QUESTION_COUNT: Readonly<Record<QuizMode, number>> = {
  /** As in the original games. */
  classic: QUIZ.rules.questions_per_quiz,
  /**
   * Longer test for a more reliable result. Changing it requires re-running
   * `npm run calibrate` (a test fails until the draw weights match).
   */
  full: 24,
  /** Every Pokémon mode: same draw as the full test, then a pick from the whole pool. */
  every: 24,
};
