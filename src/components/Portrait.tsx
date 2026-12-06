import { motion } from 'motion/react';
import { useReducedMotion } from '../hooks/useReducedMotion.ts';
import styles from './Portrait.module.css';

/**
 * Framed portrait of the Pokémon. Placeholder until the portrait files are added:
 * shows the name's initial in the frame.
 */
export function Portrait({ pokemon }: { pokemon: string }) {
  const reduced = useReducedMotion();
  return (
    <motion.figure
      className={styles.frame}
      initial={reduced ? false : { scale: 0.2, opacity: 0, rotate: -8 }}
      animate={{ scale: 1, opacity: 1, rotate: 0 }}
      transition={{ type: 'spring', stiffness: 260, damping: 16 }}
    >
      <div className={styles.picture} aria-hidden="true">
        {pokemon.charAt(0)}
      </div>
      <figcaption className={styles.caption}>{pokemon}</figcaption>
    </motion.figure>
  );
}
