import { motion } from 'motion/react';
import { useReducedMotion } from '../hooks/useReducedMotion.ts';
import styles from './Portrait.module.css';

/** Portrait file of a Pokémon of the result grid (public/portraits/, see CREDITS.md there). */
export const portraitSrc = (pokemon: string) =>
  `${import.meta.env.BASE_URL}portraits/${pokemon.toLowerCase()}.png`;

/** Framed 40×40 pixel portrait, scaled up crisply, popping in with a spring. */
export function Portrait({ pokemon, name }: { pokemon: string; name: string }) {
  const reduced = useReducedMotion();
  return (
    <motion.figure
      className={styles.frame}
      initial={reduced ? false : { scale: 0.2, opacity: 0, rotate: -8 }}
      animate={{ scale: 1, opacity: 1, rotate: 0 }}
      transition={{ type: 'spring', stiffness: 260, damping: 16 }}
    >
      <img className={styles.picture} src={portraitSrc(pokemon)} alt="" width={40} height={40} />
      <figcaption className={styles.caption}>{name}</figcaption>
    </motion.figure>
  );
}
