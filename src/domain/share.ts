import { everyPokemon, canGet, groupOf } from './every-pool.ts';
import { pokemonFor, type QuizResult } from './scoring.ts';
import { GENDERS, NATURES, type Gender, type Nature } from './types.ts';

/** Query parameter holding a shared result: `?r=Hardy-male`, or `?r=Hardy-male-zorua` in the Every Pokémon mode. */
export const RESULT_PARAM = 'r';

export function encodeResult(result: Pick<QuizResult, 'nature' | 'gender' | 'every'>): string {
  const base = `${result.nature}-${result.gender}`;
  return result.every ? `${base}-${result.every.slug}` : base;
}

/**
 * Parses `Nature-gender` or `Nature-gender-slug` (case-insensitive). Returns null for anything
 * else, including a Pokémon that this nature and gender cannot get.
 */
export function decodeResult(value: string | null): QuizResult | null {
  const match = /^([a-z]+)-([a-z]+)(?:-([a-z0-9-]+))?$/i.exec(value?.trim() ?? '');
  if (!match) return null;
  const [, rawNature = '', rawGender = '', slug] = match;
  const nature = NATURES.find((n) => n.toLowerCase() === rawNature.toLowerCase());
  const gender = GENDERS.find((g) => g === rawGender.toLowerCase());
  if (!nature || !gender) return null;
  if (slug === undefined) return resultFor(nature, gender);
  const every = everyPokemon(slug.toLowerCase());
  if (!every || every.group !== groupOf(nature) || !canGet(every, gender)) return null;
  return { nature, gender, pokemon: every.name.en, every };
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
