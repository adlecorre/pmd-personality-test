import { pokemonFor, type QuizResult } from './scoring.ts';
import { GENDERS, NATURES, type Gender, type Nature } from './types.ts';

/** Query parameter holding a shared result, e.g. `?r=Hardy-male`. */
export const RESULT_PARAM = 'r';

export function encodeResult(result: Pick<QuizResult, 'nature' | 'gender'>): string {
  return `${result.nature}-${result.gender}`;
}

/** Parses `Nature-gender` (case-insensitive). Returns null for anything else. */
export function decodeResult(value: string | null): QuizResult | null {
  const match = /^([a-z]+)-([a-z]+)$/i.exec(value?.trim() ?? '');
  if (!match) return null;
  const [, rawNature = '', rawGender = ''] = match;
  const nature = NATURES.find((n) => n.toLowerCase() === rawNature.toLowerCase());
  const gender = GENDERS.find((g) => g === rawGender.toLowerCase());
  return nature && gender ? resultFor(nature, gender) : null;
}

export function resultFor(nature: Nature, gender: Gender): QuizResult {
  return { nature, gender, pokemon: pokemonFor(nature, gender) };
}

/** Result shared in a URL's query string, if any. */
export function resultFromUrl(url: string): QuizResult | null {
  return decodeResult(new URL(url).searchParams.get(RESULT_PARAM));
}

/** `url` with the result set (or removed when null), other parameters kept. */
export function urlWithResult(url: string, result: QuizResult | null): string {
  const next = new URL(url);
  if (result) next.searchParams.set(RESULT_PARAM, encodeResult(result));
  else next.searchParams.delete(RESULT_PARAM);
  return next.toString();
}
