/**
 * Types for `data/pmd_quiz.json`.
 *
 * The JSON file is the single source of truth and is never modified: these types
 * describe it, and `parseQuizData` checks that it matches them at load time.
 */

export const NATURES = [
  'Hardy',
  'Docile',
  'Brave',
  'Jolly',
  'Impish',
  'Naive',
  'Timid',
  'Hasty',
  'Sassy',
  'Calm',
  'Relaxed',
  'Lonely',
  'Quirky',
  'Bold',
  'Quiet',
  'Rash',
] as const;
export type Nature = (typeof NATURES)[number];

export const GENDERS = ['male', 'female'] as const;
export type Gender = (typeof GENDERS)[number];

export const GAME_IDS = ['RBRT', 'EoTD', 'EoS'] as const;
export type GameId = (typeof GAME_IDS)[number];

/** Question ids look like `Q043`. */
export type QuestionId = `Q${string}`;

/** Points per nature. Already normalised to one integer scale: apply no factor. */
export type Points = Partial<Record<Nature, number>>;

export interface Answer {
  readonly text: string;
  /** Points granted when this answer is picked. */
  readonly pts?: Points;
  /** Follow-up question asked right after this answer. */
  readonly next?: QuestionId;
}

export interface Question {
  readonly id: QuestionId;
  /** Games the question appears in. */
  readonly games: readonly GameId[];
  readonly text: string;
  readonly answers: readonly Answer[];
  /** Follow-ups are only reached through an answer's `next`, never drawn directly. */
  readonly followup?: boolean;
}

export interface GameInfo {
  readonly name: string;
  /**
   * Factor that was applied when the source data was normalised.
   * Informational only: the points in the file already include it.
   */
  readonly factor: number;
}

export interface QuizMeta {
  readonly source: readonly string[];
  readonly points_scale: string;
  readonly games: Readonly<Record<GameId, GameInfo>>;
  readonly result_grid_from: GameId;
}

export interface QuizRules {
  readonly questions_per_quiz: number;
  readonly followups_count_toward_8: boolean;
  readonly followup_questions_are_never_drawn_directly: boolean;
  readonly final_question: { readonly text: string; readonly answers: readonly Gender[] };
  readonly result: string;
}

/** The Pokémon you become, for each nature and gender. */
export type ResultGrid = Readonly<Record<Nature, Readonly<Record<Gender, string>>>>;

export interface QuizData {
  readonly meta: QuizMeta;
  readonly rules: QuizRules;
  readonly natures: readonly Nature[];
  readonly questions: readonly Question[];
  readonly results: ResultGrid;
}
