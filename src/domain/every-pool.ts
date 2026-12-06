import raw from './every-pool.json';
import { pick, type Rng } from './rng.ts';
import { NATURES, type Gender, type Nature } from './types.ts';

/**
 * The "Every Pokémon" mode: the result is any base-stage Pokémon that evolves, picked at
 * random among those whose stats match the player's nature and who can have their gender.
 * The pool and its groups are computed offline by `scripts/build_every_pool.py`; the method
 * is documented in docs/every-pokemon-mode.md.
 */

/** Rarity tiers, from the most to the least common. A label only: it does not affect the pick. */
export const TIERS = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythical'] as const;
export type Tier = (typeof TIERS)[number];

/** A Pokémon's nature group: the nature its stats lean towards, or "balanced" for flat stats. */
export type NatureGroup = Exclude<Nature, 'Hardy' | 'Docile' | 'Quirky'> | 'balanced';

export interface EveryPokemon {
  /** National Pokédex number. */
  readonly dex: number;
  /** PokéAPI name, also the portrait file name, e.g. `nidoran-f`. */
  readonly slug: string;
  readonly name: { readonly en: string; readonly fr: string };
  readonly group: NatureGroup;
  /** Whether a boy (male or genderless) can get it. */
  readonly boy: boolean;
  /** Whether a girl (female or genderless) can get it. */
  readonly girl: boolean;
  readonly tier: Tier;
}

/** Natures that neither raise nor lower a stat in the main games. */
const NEUTRAL: readonly Nature[] = ['Hardy', 'Docile', 'Quirky'];

export function groupOf(nature: Nature): NatureGroup {
  return NEUTRAL.includes(nature) ? 'balanced' : (nature as NatureGroup);
}

function isGroup(value: unknown): value is NatureGroup {
  return value === 'balanced' || NATURES.some((n) => n === value && !NEUTRAL.includes(n));
}

/** Checks the generated file at load time, like `parseQuizData` does for the quiz. */
export function parseEveryPool(value: unknown): EveryPokemon[] {
  const list = (value as { pokemon?: unknown } | null)?.pokemon;
  if (!Array.isArray(list) || list.length === 0) throw new Error('every-pool: no Pokémon');
  const slugs = new Set<string>();
  return list.map((entry: unknown, i) => {
    const p = entry as Partial<Record<keyof EveryPokemon, unknown>>;
    const name = p.name as Partial<Record<'en' | 'fr', unknown>> | undefined;
    const ok =
      typeof p.dex === 'number' &&
      typeof p.slug === 'string' &&
      /^[a-z0-9-]+$/.test(p.slug) &&
      typeof name?.en === 'string' &&
      typeof name.fr === 'string' &&
      isGroup(p.group) &&
      typeof p.boy === 'boolean' &&
      typeof p.girl === 'boolean' &&
      (p.boy || p.girl) &&
      TIERS.includes(p.tier as Tier);
    if (!ok || slugs.has(p.slug as string)) {
      throw new Error(`every-pool: invalid or duplicate entry #${String(i)}`);
    }
    slugs.add(p.slug as string);
    return entry as EveryPokemon;
  });
}

export const EVERY_POOL: readonly EveryPokemon[] = parseEveryPool(raw);

const BY_SLUG: ReadonlyMap<string, EveryPokemon> = new Map(EVERY_POOL.map((p) => [p.slug, p]));

export function everyPokemon(slug: string): EveryPokemon | undefined {
  return BY_SLUG.get(slug);
}

export function canGet(pokemon: EveryPokemon, gender: Gender): boolean {
  return gender === 'male' ? pokemon.boy : pokemon.girl;
}

/** Every Pokémon a player with this nature and gender can get, in Pokédex order. */
export function candidates(nature: Nature, gender: Gender): EveryPokemon[] {
  const group = groupOf(nature);
  return EVERY_POOL.filter((p) => p.group === group && canGet(p, gender));
}

/** A uniform random pick among the candidates. */
export function pickEvery(nature: Nature, gender: Gender, rng: Rng): EveryPokemon {
  return pick(rng, candidates(nature, gender));
}
