import { describe, expect, it } from 'vitest';
import { decodeResult, encodeResult, resultFromUrl, urlWithResult } from './share.ts';
import { GENDERS, NATURES } from './types.ts';

describe('result sharing', () => {
  it('round-trips every nature and gender', () => {
    for (const nature of NATURES) {
      for (const gender of GENDERS) {
        expect(decodeResult(encodeResult({ nature, gender }))).toMatchObject({ nature, gender });
      }
    }
  });

  it('resolves the Pokémon from the grid', () => {
    expect(decodeResult('Hardy-male')).toEqual({
      nature: 'Hardy',
      gender: 'male',
      pokemon: 'Torchic',
    });
  });

  it('accepts any letter case', () => {
    expect(decodeResult('quiet-FEMALE')?.nature).toBe('Quiet');
  });

  it.each([null, '', 'Hardy', 'Hardy-', 'Grumpy-male', 'Hardy-other', 'Hardy-male-x', '<script>'])(
    'rejects %j',
    (value) => {
      expect(decodeResult(value)).toBeNull();
    },
  );

  it('round-trips an Every Pokémon result and checks it against the nature and gender', () => {
    const shared = decodeResult('Relaxed-female-slowpoke');
    expect(shared).toMatchObject({ nature: 'Relaxed', pokemon: 'Slowpoke' });
    expect(shared?.every?.tier).toBeDefined();
    expect(shared && encodeResult(shared)).toBe('Relaxed-female-slowpoke');
    expect(decodeResult('Hardy-male-tyrogue')?.every?.slug).toBe('tyrogue');
    expect(decodeResult('Hardy-female-tyrogue')).toBeNull(); // Tyrogue is always male
    expect(decodeResult('Jolly-female-slowpoke')).toBeNull(); // Slowpoke is not Jolly
    expect(decodeResult('Relaxed-female-missingno')).toBeNull();
  });

  it('reads and writes the query string without touching other parameters', () => {
    const shared = urlWithResult('https://example.org/app/?lang=en', decodeResult('Rash-female'));
    expect(shared).toBe('https://example.org/app/?lang=en&r=Rash-female');
    expect(resultFromUrl(shared)?.pokemon).toBe('Torchic');
    expect(urlWithResult(shared, null)).toBe('https://example.org/app/?lang=en');
  });
});
