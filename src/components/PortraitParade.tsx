import { QUIZ } from '../domain/quiz-data.ts';
import { useReducedMotion } from '../hooks/useReducedMotion.ts';
import styles from './PortraitParade.module.css';

/** The Pokémon of the results grid, in nature order, without repeats. */
const GRID_POKEMON = [
  ...new Set(Object.values(QUIZ.results).flatMap((r) => [r.male, r.female])),
].map((name) => name.toLowerCase());

const src = (slug: string) => `${import.meta.env.BASE_URL}portraits/${slug}.png`;

/**
 * A strip of the results' portraits scrolling under the title, each one hopping in turn.
 * Decorative: hidden from assistive technology. With reduced motion it stands still.
 */
export function PortraitParade() {
  const reduced = useReducedMotion();
  // Two copies side by side, so the strip loops without a gap.
  const strip = reduced ? GRID_POKEMON : [...GRID_POKEMON, ...GRID_POKEMON];
  return (
    <div className={styles.window} aria-hidden="true">
      <div className={styles.strip} data-moving={!reduced}>
        {strip.map((slug, i) => (
          <img
            key={`${slug}-${String(i)}`}
            className={styles.portrait}
            style={{ animationDelay: `${String((i % GRID_POKEMON.length) * 0.18)}s` }}
            src={src(slug)}
            alt=""
            width={40}
            height={40}
            loading="lazy"
          />
        ))}
      </div>
    </div>
  );
}
