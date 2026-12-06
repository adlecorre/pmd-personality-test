import { QUIZ } from '../domain/quiz-data.ts';
import type { GameId } from '../domain/types.ts';
import styles from './GameBadge.module.css';

/** Small tag naming the game(s) a question comes from. */
export function GameBadges({ games }: { games: readonly GameId[] }) {
  return (
    <>
      {games.map((game) => (
        <span key={game} className={styles.badge} title={QUIZ.meta.games[game].name}>
          <span aria-hidden="true">{game}</span>
          <span className="sr-only">From {QUIZ.meta.games[game].name}</span>
        </span>
      ))}
    </>
  );
}
