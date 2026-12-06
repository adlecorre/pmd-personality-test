import type { GameId } from '../domain/types.ts';
import { useI18n } from '../i18n/I18nContext.tsx';
import { GAME_CHIPS, GAME_NAMES, type GameChipId } from '../i18n/names.ts';
import styles from './GameBadge.module.css';

const isChipId = (id: string): id is GameChipId => id in GAME_CHIPS.en;

/** One chip per game, or one for a known combination of games. */
export function chipsFor(games: readonly GameId[]): GameChipId[] {
  const combined = games.join('+');
  return isChipId(combined) ? [combined] : [...games];
}

/** Coloured chips naming the game(s) a question comes from. */
export function GameBadges({ games }: { games: readonly GameId[] }) {
  const { locale, t } = useI18n();
  const fullNames = games.map((game) => GAME_NAMES[locale][game]);
  return (
    <>
      {chipsFor(games).map((chip) => (
        <span
          key={chip}
          className={styles.badge}
          data-game={chip}
          title={fullNames.join(' / ')}
          aria-hidden="true"
        >
          {GAME_CHIPS[locale][chip]}
        </span>
      ))}
      <span className="sr-only">{t.fromGame(fullNames.join(', '))}</span>
    </>
  );
}
