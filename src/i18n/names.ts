import type { GameId, Nature } from '../domain/types.ts';
import type { Locale } from './locale.ts';

/** Nature names as shown by the games. French: Pokémon Donjon Mystère : Explorateurs du Ciel. */
export const NATURE_NAMES: Readonly<Record<Locale, Readonly<Record<Nature, string>>>> = {
  en: {
    Hardy: 'Hardy',
    Docile: 'Docile',
    Brave: 'Brave',
    Jolly: 'Jolly',
    Impish: 'Impish',
    Naive: 'Naive',
    Timid: 'Timid',
    Hasty: 'Hasty',
    Sassy: 'Sassy',
    Calm: 'Calm',
    Relaxed: 'Relaxed',
    Lonely: 'Lonely',
    Quirky: 'Quirky',
    Bold: 'Bold',
    Quiet: 'Quiet',
    Rash: 'Rash',
  },
  fr: {
    Hardy: 'Intrépide',
    Docile: 'Serviable',
    Brave: 'Courageux',
    Jolly: 'Enjoué',
    Impish: 'Espiègle',
    Naive: 'Naïf',
    Timid: 'Timide',
    Hasty: 'Pressé',
    Sassy: 'Effronté',
    Calm: 'Calme',
    Relaxed: 'Relax',
    Lonely: 'Solitaire',
    Quirky: 'Lunatique',
    Bold: 'Audacieux',
    Quiet: 'Silencieux',
    Rash: 'Spontané',
  },
};

/** French names of the 19 Pokémon of the result grid (keys: English names from the data). */
const POKEMON_FR: Readonly<Record<string, string>> = {
  Bulbasaur: 'Bulbizarre',
  Charmander: 'Salamèche',
  Squirtle: 'Carapuce',
  Pikachu: 'Pikachu',
  Vulpix: 'Goupix',
  Eevee: 'Évoli',
  Chikorita: 'Germignon',
  Cyndaquil: 'Héricendre',
  Totodile: 'Kaïminus',
  Phanpy: 'Phanpy',
  Treecko: 'Arcko',
  Torchic: 'Poussifeu',
  Mudkip: 'Gobou',
  Skitty: 'Skitty',
  Turtwig: 'Tortipouss',
  Chimchar: 'Ouisticram',
  Piplup: 'Tiplouf',
  Shinx: 'Lixy',
  Riolu: 'Riolu',
};

export function pokemonName(pokemon: string, locale: Locale): string {
  return locale === 'fr' ? (POKEMON_FR[pokemon] ?? pokemon) : pokemon;
}

export const POKEMON_FR_NAMES = POKEMON_FR;

/** Game titles for the question badges. */
export const GAME_NAMES: Readonly<Record<Locale, Readonly<Record<GameId, string>>>> = {
  en: {
    RBRT: 'Red/Blue Rescue Team',
    EoTD: 'Explorers of Time/Darkness',
    EoS: 'Explorers of Sky',
  },
  fr: {
    RBRT: 'Équipe de Secours Rouge/Bleue',
    EoTD: 'Explorateurs du Temps/de l’Ombre',
    EoS: 'Explorateurs du Ciel',
  },
};
