import type { GameId } from '../domain/types.ts';
import { useI18n } from '../i18n/I18nContext.tsx';
import { GAME_NAMES } from '../i18n/names.ts';
import styles from './GameBadge.module.css';

/** Small tag naming the game(s) a question comes from. */
export function GameBadges({ games }: { games: readonly GameId[] }) {
  const { locale, t } = useI18n();
  return (
    <>
      {games.map((game) => (
        <span key={game} className={styles.badge} title={GAME_NAMES[locale][game]}>
          <span aria-hidden="true">{game}</span>
          <span className="sr-only">{t.fromGame(GAME_NAMES[locale][game])}</span>
        </span>
      ))}
    </>
  );
}
