import { describe, expect, it } from 'vitest';
import {
  EVERY_POOL,
  TIERS,
  candidates,
  everyPokemon,
  groupOf,
  parseEveryPool,
  pickEvery,
} from './every-pool.ts';
import { createRng } from './rng.ts';
import { GENDERS, NATURES } from './types.ts';

describe('every Pokémon pool', () => {
  it('holds the 335 Pokémon of the design document', () => {
    expect(EVERY_POOL).toHaveLength(335);
  });

  it('cuts the tiers at 25/25/20/15/10/5 % of the pool', () => {
    const sizes = TIERS.map((tier) => EVERY_POOL.filter((p) => p.tier === tier).length);
    expect(sizes).toEqual([84, 83, 68, 50, 33, 17]);
  });

  it('maps the neutral natures to the balanced group', () => {
    expect(groupOf('Hardy')).toBe('balanced');
    expect(groupOf('Docile')).toBe('balanced');
    expect(groupOf('Quirky')).toBe('balanced');
    expect(groupOf('Relaxed')).toBe('Relaxed');
  });

  it('gives every nature and gender at least two candidates', () => {
    for (const nature of NATURES) {
      for (const gender of GENDERS) {
        expect(candidates(nature, gender).length, `${nature} ${gender}`).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('only picks Pokémon of the right group that the player’s gender can get', () => {
    const rng = createRng(3);
    for (let i = 0; i < 500; i++) {
      for (const nature of NATURES) {
        for (const gender of GENDERS) {
          const p = pickEvery(nature, gender, rng);
          expect(p.group).toBe(groupOf(nature));
          expect(gender === 'male' ? p.boy : p.girl).toBe(true);
        }
      }
    }
  });

  it('keeps single-gender species away from the other gender', () => {
    const happiny = everyPokemon('happiny');
    const tyrogue = everyPokemon('tyrogue');
    expect(happiny && [happiny.boy, happiny.girl]).toEqual([false, true]);
    expect(tyrogue && [tyrogue.boy, tyrogue.girl]).toEqual([true, false]);
  });

  it('can reach every candidate, with a deterministic pick for a seed', () => {
    const pool = candidates('Bold', 'female');
    const seen = new Set<string>();
    const rng = createRng(11);
    for (let i = 0; i < 200; i++) seen.add(pickEvery('Bold', 'female', rng).slug);
    expect(seen.size).toBe(pool.length);
    expect(pickEvery('Calm', 'male', createRng(5))).toBe(pickEvery('Calm', 'male', createRng(5)));
  });

  it.each([
    null,
    { pokemon: [] },
    { pokemon: [{ dex: 1, slug: 'Bad Slug', name: { en: 'x', fr: 'x' } }] },
  ])('rejects malformed data %#', (value) => {
    expect(() => parseEveryPool(value)).toThrow(/every-pool/);
  });
});
