import {
  GAME_IDS,
  GENDERS,
  NATURES,
  type Answer,
  type GameId,
  type GameInfo,
  type Gender,
  type Nature,
  type Points,
  type Question,
  type QuestionId,
  type QuizData,
  type QuizMeta,
  type QuizRules,
  type ResultGrid,
} from './types.ts';

/** Thrown when the quiz data does not match the expected format. */
export class QuizDataError extends Error {
  constructor(path: string, message: string) {
    super(`Invalid quiz data at ${path}: ${message}`);
    this.name = 'QuizDataError';
  }
}

type Json = Record<string, unknown>;

function fail(path: string, message: string): never {
  throw new QuizDataError(path, message);
}

function isObject(value: unknown): value is Json {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function object(value: unknown, path: string): Json {
  return isObject(value) ? value : fail(path, 'expected an object');
}

function array(value: unknown, path: string): unknown[] {
  return Array.isArray(value) ? value : fail(path, 'expected an array');
}

function string(value: unknown, path: string): string {
  return typeof value === 'string' && value.length > 0
    ? value
    : fail(path, 'expected a non-empty string');
}

function boolean(value: unknown, path: string): boolean {
  return typeof value === 'boolean' ? value : fail(path, 'expected a boolean');
}

function integer(value: unknown, path: string): number {
  return Number.isInteger(value) ? (value as number) : fail(path, 'expected an integer');
}

function oneOf<T extends string>(allowed: readonly T[], value: unknown, path: string): T {
  return allowed.includes(value as T)
    ? (value as T)
    : fail(path, `expected one of ${allowed.join(', ')}, got ${JSON.stringify(value)}`);
}

function questionId(value: unknown, path: string): QuestionId {
  const id = string(value, path);
  return /^Q\d+$/.test(id) ? (id as QuestionId) : fail(path, `malformed question id "${id}"`);
}

function parsePoints(value: unknown, path: string): Points {
  const raw = object(value, path);
  const points: Points = {};
  for (const [key, pts] of Object.entries(raw)) {
    points[oneOf(NATURES, key, `${path}.${key}`)] = integer(pts, `${path}.${key}`);
  }
  if (Object.keys(points).length === 0) fail(path, 'expected at least one nature');
  return points;
}

function parseAnswer(value: unknown, path: string): Answer {
  const raw = object(value, path);
  const answer: { text: string; pts?: Points; next?: QuestionId } = {
    text: string(raw.text, `${path}.text`),
  };
  if (raw.pts !== undefined) answer.pts = parsePoints(raw.pts, `${path}.pts`);
  if (raw.next !== undefined) answer.next = questionId(raw.next, `${path}.next`);
  if (answer.pts === undefined && answer.next === undefined) {
    fail(path, 'an answer needs points, a follow-up, or both');
  }
  return answer;
}

function parseQuestion(value: unknown, path: string): Question {
  const raw = object(value, path);
  const games = array(raw.games, `${path}.games`).map((g, i) =>
    oneOf(GAME_IDS, g, `${path}.games[${i}]`),
  );
  if (games.length === 0) fail(`${path}.games`, 'expected at least one game');
  const answers = array(raw.answers, `${path}.answers`).map((a, i) =>
    parseAnswer(a, `${path}.answers[${i}]`),
  );
  if (answers.length === 0) fail(`${path}.answers`, 'expected at least one answer');
  const question: {
    id: QuestionId;
    games: GameId[];
    text: string;
    answers: Answer[];
    followup?: boolean;
  } = {
    id: questionId(raw.id, `${path}.id`),
    games,
    text: string(raw.text, `${path}.text`),
    answers,
  };
  if (raw.followup !== undefined) question.followup = boolean(raw.followup, `${path}.followup`);
  return question;
}

function parseMeta(value: unknown, path: string): QuizMeta {
  const raw = object(value, path);
  const rawGames = object(raw.games, `${path}.games`);
  const games = {} as Record<GameId, GameInfo>;
  for (const id of GAME_IDS) {
    const game = object(rawGames[id], `${path}.games.${id}`);
    games[id] = {
      name: string(game.name, `${path}.games.${id}.name`),
      factor: integer(game.factor, `${path}.games.${id}.factor`),
    };
  }
  return {
    source: array(raw.source, `${path}.source`).map((s, i) => string(s, `${path}.source[${i}]`)),
    points_scale: string(raw.points_scale, `${path}.points_scale`),
    games,
    result_grid_from: oneOf(GAME_IDS, raw.result_grid_from, `${path}.result_grid_from`),
  };
}

function parseRules(value: unknown, path: string): QuizRules {
  const raw = object(value, path);
  const final = object(raw.final_question, `${path}.final_question`);
  const perQuiz = integer(raw.questions_per_quiz, `${path}.questions_per_quiz`);
  if (perQuiz < 1) fail(`${path}.questions_per_quiz`, 'expected a positive integer');
  return {
    questions_per_quiz: perQuiz,
    followups_count_toward_8: boolean(
      raw.followups_count_toward_8,
      `${path}.followups_count_toward_8`,
    ),
    followup_questions_are_never_drawn_directly: boolean(
      raw.followup_questions_are_never_drawn_directly,
      `${path}.followup_questions_are_never_drawn_directly`,
    ),
    final_question: {
      text: string(final.text, `${path}.final_question.text`),
      answers: array(final.answers, `${path}.final_question.answers`).map((g, i) =>
        oneOf(GENDERS, g, `${path}.final_question.answers[${i}]`),
      ),
    },
    result: string(raw.result, `${path}.result`),
  };
}

function parseResults(value: unknown, path: string): ResultGrid {
  const raw = object(value, path);
  const grid = {} as Record<Nature, Record<Gender, string>>;
  for (const nature of NATURES) {
    const row = object(raw[nature], `${path}.${nature}`);
    grid[nature] = {
      male: string(row.male, `${path}.${nature}.male`),
      female: string(row.female, `${path}.${nature}.female`),
    };
  }
  for (const key of Object.keys(raw)) oneOf(NATURES, key, `${path}.${key}`);
  return grid;
}

/** Cross-reference checks that the per-field parsers cannot do alone. */
function checkIntegrity(data: QuizData): void {
  const byId = new Map<QuestionId, Question>();
  data.questions.forEach((q, i) => {
    if (byId.has(q.id)) fail(`questions[${i}].id`, `duplicate id ${q.id}`);
    byId.set(q.id, q);
  });

  const targets = new Set<QuestionId>();
  for (const q of data.questions) {
    q.answers.forEach((a, i) => {
      if (a.next === undefined) return;
      const target = byId.get(a.next);
      const path = `${q.id}.answers[${i}].next`;
      if (!target) fail(path, `unknown question ${a.next}`);
      if (!target.followup) fail(path, `${a.next} is not marked as a follow-up`);
      targets.add(a.next);
    });
  }
  for (const q of data.questions) {
    if (q.followup && !targets.has(q.id)) fail(q.id, 'follow-up is never reached');
  }

  // Follow-up chains must end: walk each one and reject cycles.
  const visit = (q: Question, chain: readonly QuestionId[]): void => {
    if (chain.includes(q.id)) fail(q.id, `follow-up cycle ${[...chain, q.id].join(' -> ')}`);
    for (const a of q.answers) {
      const next = a.next === undefined ? undefined : byId.get(a.next);
      if (next) visit(next, [...chain, q.id]);
    }
  };
  data.questions.forEach((q) => {
    visit(q, []);
  });

  const drawable = data.questions.filter((q) => !q.followup).length;
  if (drawable < data.rules.questions_per_quiz) {
    fail(
      'questions',
      `only ${drawable} drawable questions for ${data.rules.questions_per_quiz} per quiz`,
    );
  }
}

/**
 * Validates raw JSON against the quiz format and returns it typed.
 * Throws a `QuizDataError` naming the offending path on the first problem found.
 */
export function parseQuizData(value: unknown): QuizData {
  const raw = object(value, '$');
  const natures = array(raw.natures, 'natures').map((n, i) => oneOf(NATURES, n, `natures[${i}]`));
  if (new Set(natures).size !== NATURES.length) {
    fail('natures', `expected the ${NATURES.length} natures exactly once each`);
  }
  const data: QuizData = {
    meta: parseMeta(raw.meta, 'meta'),
    rules: parseRules(raw.rules, 'rules'),
    natures,
    questions: array(raw.questions, 'questions').map((q, i) => parseQuestion(q, `questions[${i}]`)),
    results: parseResults(raw.results, 'results'),
  };
  checkIntegrity(data);
  return data;
}
