import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { useSound } from '../audio/SoundContext.tsx';
import type { Sfx } from '../audio/sound-engine.ts';
import { TIERS, type Tier } from '../domain/every-pool.ts';
import { useReducedMotion } from '../hooks/useReducedMotion.ts';
import styles from './TierReveal.module.css';

/** Rank of a tier: 0 for common up to 5 for mythical. Each tier adds to the ones below. */
const rank = (tier: Tier) => TIERS.indexOf(tier);
const at = (tier: Tier, from: Tier) => rank(tier) >= rank(from);

/** Suspense before the Pokémon shows up, in ms: Legendary and Mythical only. */
const SUSPENSE: Partial<Record<Tier, number>> = { legendary: 1500, mythical: 2200 };

/** Suspense length for a tier, 0 for none (always 0 with reduced motion). */
export const suspenseMs = (tier: Tier | undefined, reduced: boolean) =>
  reduced || tier === undefined ? 0 : (SUSPENSE[tier] ?? 0);

/** True for `ms` once `ms` turns positive, then false for good. */
export function useSuspense(ms: number): boolean {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (ms <= 0 || done) return;
    const timer = window.setTimeout(() => {
      setDone(true);
    }, ms);
    return () => {
      window.clearTimeout(timer);
    };
  }, [ms, done]);
  return ms > 0 && !done;
}

const REVEAL_SOUND: Partial<Record<Tier, Sfx>> = {
  rare: 'chime',
  epic: 'chime',
  legendary: 'fanfare',
  mythical: 'jingle',
};
const CHARGE_SOUND: Partial<Record<Tier, Sfx>> = { legendary: 'charge', mythical: 'chargeLong' };

/** Shock waves leaving the portrait as it lands. */
const RINGS: Partial<Record<Tier, number>> = { epic: 1, legendary: 2, mythical: 3 };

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
  [50, -6],
  [-4, 40],
  [102, 40],
  [50, 104],
] as const;

/** Points on a circle, with a hue each: for bursts and for the light gathering in. */
const ring = (count: number, radius: number, spread: number) =>
  Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * 2 * Math.PI;
    const distance = radius + (i % 3) * spread;
    return [Math.cos(angle) * distance, Math.sin(angle) * distance, (i * 47) % 360] as const;
  });
const BURST = ring(36, 150, 45);
const GOLD_BURST = ring(18, 140, 40);
const GATHER = ring(18, 240, 30);

/** Pieces falling across the screen: horizontal position (%), delay and duration (s). */
const RAIN = Array.from(
  { length: 32 },
  (_, i) => [(i * 37) % 100, ((i * 13) % 20) / 10, 2.4 + ((i * 7) % 10) / 6] as const,
);

const vars = (values: Record<string, string | number>) => values as CSSProperties;
const px = (n: number) => `${n.toFixed(1)}px`;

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
  /** During the suspense (see useSuspense): light gathers in, the Pokémon is not shown yet. */
  waiting: boolean;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();
  const { playSfx } = useSound();

  useEffect(() => {
    const sound = (waiting ? CHARGE_SOUND : REVEAL_SOUND)[tier];
    if (sound && !reduced) playSfx(sound);
  }, [waiting, tier, reduced, playSfx]);

  if (reduced) return <div data-tier={tier}>{children}</div>;

  if (waiting) {
    return (
      <div className={styles.stage} data-tier={tier} aria-hidden="true">
        <div className={styles.suspense} />
        {GATHER.map(([x, y], i) => (
          <span
            key={i}
            className={styles.gather}
            style={vars({ '--x': px(x), '--y': px(y), '--i': i })}
          />
        ))}
        <div className={styles.orb} />
      </div>
    );
  }

  const myth = tier === 'mythical';
  const rain = at(tier, 'legendary') ? RAIN.slice(0, myth ? 32 : 16) : [];
  const sparkles = at(tier, 'rare') ? SPARKLES : at(tier, 'uncommon') ? SPARKLES.slice(0, 4) : [];

  // Full-screen layers stay outside the shaking stage: a transform would pin them to it.
  const screen = at(tier, 'epic') && (
    <div data-tier={tier} aria-hidden="true">
      <div className={styles.tint} />
      {myth && <div className={styles.rainbow} />}
      {rain.map(([x, delay, duration], i) => (
        <span
          key={i}
          className={myth ? styles.confetti : styles.goldRain}
          style={vars({
            '--x': `${String(x)}%`,
            '--delay': `${String(delay)}s`,
            '--duration': `${String(duration)}s`,
            '--hue': (i * 53) % 360,
          })}
        />
      ))}
      <div className={styles.flash} />
    </div>
  );

  return (
    <>
      {screen}
      <div
        className={[
          styles.stage,
          myth ? styles.shakeHard : at(tier, 'legendary') ? styles.shake : '',
          at(tier, 'rare') ? styles.glow : '',
          at(tier, 'epic') ? styles.flip : '',
        ].join(' ')}
        data-tier={tier}
      >
        <div className={styles.effects} aria-hidden="true">
          {at(tier, 'epic') && <div className={styles.rays} />}
          {at(tier, 'legendary') && <div className={styles.raysBack} />}
          {Array.from({ length: RINGS[tier] ?? 0 }, (_, i) => (
            <span key={`r${String(i)}`} className={styles.shockwave} style={vars({ '--i': i })} />
          ))}
          {sparkles.map(([x, y], i) => (
            <span
              key={`s${String(i)}`}
              className={at(tier, 'rare') ? styles.rising : styles.sparkle}
              style={vars({ '--x': `${String(x)}%`, '--y': `${String(y)}%`, '--i': i })}
            />
          ))}
          {at(tier, 'legendary') &&
            (myth ? BURST : GOLD_BURST).map(([dx, dy, hue], i) => (
              <span
                key={`b${String(i)}`}
                className={myth ? styles.particle : styles.goldParticle}
                style={vars({ '--dx': px(dx), '--dy': px(dy), '--hue': hue })}
              />
            ))}
        </div>
        <div className={styles.portrait}>{children}</div>
      </div>
    </>
  );
}
