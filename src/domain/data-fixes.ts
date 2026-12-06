import type { Answer, QuestionId, QuizData } from './types.ts';

/**
 * Corrections applied to `data/pmd_quiz.json` when it loads. The file stays exactly as provided
 * (it is the reference engine's data); each fix here is documented with its source.
 */

interface AddedAnswer {
  readonly answer: Answer;
  /** French text of the answer: the translations file mirrors the data file. */
  readonly fr: string;
}

/**
 * Answers missing from the data file. Q138 ("Have you ever blurted something out without
 * thinking about the consequences first?") only has "Yes." there, which made it a free point.
 * Pokébip's Explorers of Sky list gives "Non. (Intrépide +1)": Hardy, +2 at this file's scale
 * (Pokébip's Explorers of Sky points are halved, see scripts/build_questions_fr.py).
 */
export const ADDED_ANSWERS: Readonly<Partial<Record<QuestionId, readonly AddedAnswer[]>>> = {
  Q138: [{ answer: { text: 'No.', pts: { Hardy: 2 } }, fr: 'Non.' }],
};

/** The data with the added answers. Returns new objects; `data` is left untouched. */
export function applyDataFixes(data: QuizData): QuizData {
  return {
    ...data,
    questions: data.questions.map((question) => {
      const added = ADDED_ANSWERS[question.id];
      if (!added) return question;
      return { ...question, answers: [...question.answers, ...added.map((a) => a.answer)] };
    }),
  };
}
