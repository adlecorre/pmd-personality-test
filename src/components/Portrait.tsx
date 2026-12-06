import { motion } from 'motion/react';
import type { Tier } from '../domain/every-pool.ts';
import type { QuizResult } from '../domain/scoring.ts';
import { useReducedMotion } from '../hooks/useReducedMotion.ts';
import styles from './Portrait.module.css';

/**
 * Portrait file of the result's Pokémon: public/portraits/ for the results grid,
 * public/portraits/every/ for the Every Pokémon mode (see CREDITS.md in each).
 */
export const portraitSrc = (result: Pick<QuizResult, 'pokemon' | 'every'>) =>
  result.every
    ? `${import.meta.env.BASE_URL}portraits/every/${result.every.slug}.png`
    : `${import.meta.env.BASE_URL}portraits/${result.pokemon.toLowerCase()}.png`;

interface PortraitProps {
  src: string;
  name: string;
  /** Rarity tier and its label, Every Pokémon mode only. */
  tier?: { readonly id: Tier; readonly label: string } | undefined;
}

/** Framed 40×40 pixel portrait, scaled up crisply, popping in with a spring. */
export function Portrait({ src, name, tier }: PortraitProps) {
  const reduced = useReducedMotion();
  return (
    <motion.figure
      className={styles.frame}
      data-tier={tier?.id}
      initial={reduced ? false : { scale: 0.2, opacity: 0, rotate: -8 }}
      animate={{ scale: 1, opacity: 1, rotate: 0 }}
      transition={{ type: 'spring', stiffness: 260, damping: 16 }}
    >
      {/* data-picture: hook for the tier effects drawn over the picture (TierReveal). */}
      <span className={styles.pictureBox} data-picture>
        <img className={styles.picture} src={src} alt="" width={40} height={40} />
      </span>
      <figcaption className={styles.caption}>
        {name}
        {tier && <span className={styles.tier}>{tier.label}</span>}
      </figcaption>
    </motion.figure>
  );
}
