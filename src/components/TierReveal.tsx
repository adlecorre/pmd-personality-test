import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { useSound } from '../audio/SoundContext.tsx';
import type { Sfx } from '../audio/sound-engine.ts';
import { TIERS, type Tier } from '../domain/every-pool.ts';
import { useReducedMotion } from '../hooks/useReducedMotion.ts';
import styles from './TierReveal.module.css';

/** Rank of a tier: 0 for common up to 5 for mythical. Each tier adds to the ones below. */
const rank = (tier: Tier) => TIERS.indexOf(tier);
const at = (tier: Tier, from: Tier) => rank(tier) >= rank(from);

/** Suspense before a Legendary or Mythical shows up, in ms. */
export const SUSPENSE_MS = 1200;

const SOUND: Partial<Record<Tier, Sfx>> = {
  rare: 'chime',
  epic: 'chime',
  legendary: 'fanfare',
  mythical: 'jingle',
};

/** Fixed sparkle positions around the portrait (% of the box), so renders are stable. */
const SPARKLES = [
  [8, 12],
  [88, 18],
  [4, 70],
  [94, 64],
  [30, 0],
  [70, 96],
  [16, 92],
  [80, 2],
] as const;

const BURST = Array.from({ length: 24 }, (_, i) => {
  const angle = (i / 24) * 2 * Math.PI;
  const distance = 140 + (i % 3) * 40;
  return [Math.cos(angle) * distance, Math.sin(angle) * distance, (i * 47) % 360] as const;
});

const vars = (values: Record<string, string | number>) => values as CSSProperties;

/** Whether this tier waits before showing the Pokémon (never with reduced motion). */
export const hasSuspense = (tier: Tier | undefined, reduced: boolean) =>
  !reduced && tier !== undefined && at(tier, 'legendary');

/** True for SUSPENSE_MS once `active` turns true, then false. */
export function useSuspense(active: boolean): boolean {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!active || done) return;
    const timer = window.setTimeout(() => {
      setDone(true);
    }, SUSPENSE_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [active, done]);
  return active && !done;
}

/**
 * Wraps the result portrait in the Every Pokémon mode with effects that grow with the tier
 * (docs/every-pokemon-mode.md, section 4.5). With reduced motion, only the portrait's coloured
 * frame and tier name remain (drawn by Portrait). Sounds go through the sound switch.
 */
export function TierReveal({
  tier,
  waiting,
  children,
}: {
  tier: Tier;
  /** During the suspense (see useSuspense): the Pokémon is not shown yet. */
  waiting: boolean;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();
  const { playSfx } = useSound();
  const shown = !waiting;

  useEffect(() => {
    const sound = SOUND[tier];
    if (shown && sound) playSfx(sound);
  }, [shown, tier, playSfx]);

  if (reduced) return <div data-tier={tier}>{children}</div>;

  if (!shown) {
    return (
      <div className={styles.stage} data-tier={tier}>
        <div className={styles.suspense} aria-hidden="true" />
        <div className={styles.dots} aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
      </div>
    );
  }

  // Full-screen layers stay outside the shaking stage: a transform would pin them to it.
  const screen = at(tier, 'epic') && (
    <div data-tier={tier} aria-hidden="true">
      <div className={styles.tint} />
      {tier === 'mythical' && <div className={styles.rainbow} />}
      <div className={styles.flash} />
    </div>
  );

  const effects = (
    <>
      {at(tier, 'epic') && <div className={styles.rays} />}
      {at(tier, 'uncommon') &&
        SPARKLES.slice(0, at(tier, 'rare') ? 8 : 4).map(([x, y], i) => (
          <span
            key={`s${String(i)}`}
            className={at(tier, 'rare') ? styles.rising : styles.sparkle}
            style={vars({ '--x': `${String(x)}%`, '--y': `${String(y)}%`, '--i': i })}
          />
        ))}
      {tier === 'mythical' &&
        BURST.map(([dx, dy, hue], i) => (
          <span
            key={`b${String(i)}`}
            className={styles.particle}
            style={vars({ '--dx': `${String(dx)}px`, '--dy': `${String(dy)}px`, '--hue': hue })}
          />
        ))}
    </>
  );

  return (
    <>
      {screen}
      <div
        className={`${styles.stage} ${at(tier, 'legendary') ? styles.shake : ''}`}
        data-tier={tier}
      >
        <div className={styles.effects} aria-hidden="true">
          {effects}
        </div>
        <div className={styles.portrait}>{children}</div>
      </div>
    </>
  );
}
