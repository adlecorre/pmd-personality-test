/** Background music, served from public/media/. Change the file name here only. */
const MUSIC_FILE = '03. Welcome to the World of Pokémon!.mp3';
export const MUSIC_SRC = `${import.meta.env.BASE_URL}media/${encodeURIComponent(MUSIC_FILE)}`;

/** Music volume once faded in, in [0, 1]. */
export const MUSIC_VOLUME = 0.45;

/** localStorage keys for user preferences. */
export const STORAGE_KEYS = {
  sound: 'pmd-test.sound',
  gameBadge: 'pmd-test.game-badge',
  locale: 'pmd-test.locale',
} as const;
