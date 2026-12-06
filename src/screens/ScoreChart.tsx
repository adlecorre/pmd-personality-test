import { motion } from 'motion/react';
import { leaders, type Score } from '../domain/scoring.ts';
import { NATURES, type Nature } from '../domain/types.ts';
import { useReducedMotion } from '../hooks/useReducedMotion.ts';
import { natureName } from '../i18n/content.ts';
import { useI18n } from '../i18n/I18nContext.tsx';
import styles from './ScoreChart.module.css';

/**
 * Points per nature as a sorted horizontal bar chart. A single series: one colour,
 * the winning nature highlighted with colour and a text label. Built as a table so
 * the numbers are readable without the bars.
 */
export function ScoreChart({ score, winner }: { score: Score; winner: Nature }) {
  const reduced = useReducedMotion();
  const { locale, t } = useI18n();
  // Highest first; among equal scores the winner leads, then the usual nature order.
  const rank = (nature: Nature) => (nature === winner ? -1 : NATURES.indexOf(nature));
  const rows = NATURES.map((nature) => ({ nature, points: score.get(nature) ?? 0 })).sort(
    (a, b) => b.points - a.points || rank(a.nature) - rank(b.nature),
  );
  const max = Math.max(1, ...rows.map((r) => r.points));
  const tied = leaders(score);

  return (
    <table className={styles.chart}>
      <caption className={styles.caption}>
        {t.chartCaption}
        {tied.length > 1 && <span className={styles.note}>{t.chartTie(tied.length)}</span>}
      </caption>
      <thead className="sr-only">
        <tr>
          <th scope="col">{t.columnNature}</th>
          <th scope="col">{t.columnPoints}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ nature, points }, i) => {
          const isWinner = nature === winner;
          return (
            <tr key={nature} className={isWinner ? styles.winner : undefined}>
              <th scope="row" className={styles.name}>
                {natureName(nature, locale)}
                {isWinner && <span className={styles.tag}> {t.you}</span>}
              </th>
              <td className={styles.cell}>
                <span className={styles.track} aria-hidden="true">
                  <motion.span
                    className={styles.bar}
                    initial={reduced ? false : { width: 0 }}
                    animate={{ width: `${(points / max) * 100}%` }}
                    transition={{ duration: 0.6, delay: i * 0.04, ease: 'easeOut' }}
                  />
                </span>
                <span className={styles.value}>{points}</span>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
