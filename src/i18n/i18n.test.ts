import { describe, expect, it } from 'vitest';
import { EVERY_POOL } from '../domain/every-pool.ts';
import { QUIZ } from '../domain/quiz-data.ts';
import { NATURES } from '../domain/types.ts';
import { questionText } from './content.ts';
import frQuestions from './questions.fr.json';
import { detectLocale, LOCALES } from './locale.ts';
import { MESSAGES } from './messages.ts';
import {
  GAME_NAMES,
  NATURE_NAMES,
  POKEMON_FR_NAMES,
  pokemonName,
  resultPokemonName,
} from './names.ts';
import { NATURE_TEXT } from './natures-text.ts';

/** Characters the web font draws (checked against its cmap; scripts/build_font.py adds U+00A0). */
const FONT_CHARS = /^[\x20-\x7e\u00a0\u00a1-\u00ff\u0152\u0153\u2019\u2026]*$/;

const allStrings = (value: unknown): string[] => {
  if (typeof value === 'string') return [value];
  if (typeof value === 'function')
    return allStrings((value as (...a: unknown[]) => unknown)(8, 24));
  if (Array.isArray(value)) return value.flatMap(allStrings);
  if (value && typeof value === 'object') return Object.values(value).flatMap(allStrings);
  return [];
};

describe('French questions', () => {
  it('cover every question with the same number of answers', () => {
    for (const question of QUIZ.questions) {
      const fr = questionText(question, 'fr');
      expect(fr.text, question.id).not.toBe(question.text);
      expect(fr.answers, question.id).toHaveLength(question.answers.length);
      for (const answer of fr.answers) expect(answer.trim(), question.id).not.toBe('');
    }
  });

  it('come from Pokébip except a documented few', () => {
    const translated = Object.entries(frQuestions.origin)
      .filter(([, origin]) => origin.includes('translation'))
      .map(([id]) => id);
    expect(translated).toEqual(['Q059', 'Q075', 'Q090', 'Q168']);
  });

  it('only use characters the font can draw', () => {
    for (const { text, answers } of Object.values(frQuestions.questions)) {
      for (const s of [text, ...answers]) expect(s).toMatch(FONT_CHARS);
    }
  });

  it('keep English as is', () => {
    const question = QUIZ.questions[0];
    if (!question) throw new Error('no question');
    expect(questionText(question, 'en')).toEqual({
      text: question.text,
      answers: question.answers.map((a) => a.text),
    });
  });
});

describe('UI texts', () => {
  it('exist in every language, within the font', () => {
    for (const locale of LOCALES) {
      const strings = [
        ...allStrings(MESSAGES[locale]),
        ...allStrings(NATURE_TEXT[locale]),
        ...allStrings(NATURE_NAMES[locale]),
        ...allStrings(GAME_NAMES[locale]),
      ];
      for (const s of strings) {
        expect(s.length, locale).toBeGreaterThan(0);
        expect(s, locale).toMatch(FONT_CHARS);
      }
    }
  });

  it('name the 16 natures distinctly, each with a two-line portrait', () => {
    for (const locale of LOCALES) {
      expect(new Set(Object.values(NATURE_NAMES[locale])).size).toBe(16);
      for (const nature of NATURES) expect(NATURE_TEXT[locale][nature]).toHaveLength(2);
    }
  });

  it('translate every Pokémon of the result grid', () => {
    const pokemon = new Set(Object.values(QUIZ.results).flatMap((r) => [r.male, r.female]));
    expect(Object.keys(POKEMON_FR_NAMES).sort()).toEqual([...pokemon].sort());
    expect(pokemonName('Charmander', 'fr')).toBe('Salamèche');
    expect(pokemonName('Charmander', 'en')).toBe('Charmander');
  });

  it('name the Every Pokémon pool within the font, apart from ♀ and ♂ (fallback font)', () => {
    for (const { name } of EVERY_POOL) {
      for (const s of [name.en, name.fr]) expect(s.replace(/[♀♂]/g, '')).toMatch(FONT_CHARS);
    }
    const zorua = EVERY_POOL.find((p) => p.slug === 'zorua');
    expect(zorua && resultPokemonName({ pokemon: 'Zorua', every: zorua }, 'fr')).toBe('Zorua');
    expect(resultPokemonName({ pokemon: 'Charmander' }, 'fr')).toBe('Salamèche');
  });
});

describe('detectLocale', () => {
  it('picks the first supported browser language', () => {
    expect(detectLocale(['fr-FR', 'en'])).toBe('fr');
    expect(detectLocale(['de-DE', 'fr-CA'])).toBe('fr');
    expect(detectLocale(['de-DE'])).toBe('en');
    expect(detectLocale([])).toBe('en');
  });
});
