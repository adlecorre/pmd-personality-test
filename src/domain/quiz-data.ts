import raw from '../../data/pmd_quiz.json';
import { applyDataFixes } from './data-fixes.ts';
import { parseQuizData } from './parse.ts';
import type { Question, QuestionId } from './types.ts';

/**
 * The validated quiz data, with the documented fixes of data-fixes.ts. Fails fast at startup
 * if the JSON is malformed.
 */
export const QUIZ = applyDataFixes(parseQuizData(raw));

/** Questions by id, follow-ups included. */
export const QUESTIONS_BY_ID: ReadonlyMap<QuestionId, Question> = new Map(
  QUIZ.questions.map((q) => [q.id, q]),
);

/** Questions that can be drawn: everything except follow-ups. */
export const DRAWABLE_QUESTIONS: readonly Question[] = QUIZ.questions.filter((q) => !q.followup);
