// @vitest-environment jsdom
import { act, render, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TIERS } from '../domain/every-pool.ts';
import { SUSPENSE_MS, TierReveal, hasSuspense, useSuspense } from './TierReveal.tsx';

const setReducedMotion = (reduced: boolean) => {
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query) =>
      ({
        matches: reduced && query.includes('prefers-reduced-motion'),
        media: query,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      }) as unknown as MediaQueryList,
  );
};

/** Number of decorative layers and particles drawn around the portrait for a tier. */
const decorations = (container: HTMLElement) =>
  container.querySelectorAll('[aria-hidden="true"] *').length;

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('TierReveal', () => {
  beforeEach(() => {
    setReducedMotion(false);
  });

  it('adds more effects at each tier, none for Common', () => {
    const counts = TIERS.map((tier) => {
      const { container, unmount } = render(
        <TierReveal tier={tier} waiting={false}>
          <p>portrait</p>
        </TierReveal>,
      );
      const count = decorations(container);
      unmount();
      return count;
    });
    // Legendary adds the suspense, a shake and a fanfare rather than new layers.
    const [common, uncommon, rare, epic, legendary, mythical] = counts;
    expect(common).toBe(0);
    expect(uncommon).toBeGreaterThan(0);
    expect(rare).toBeGreaterThan(uncommon ?? 0);
    expect(epic).toBeGreaterThan(rare ?? 0);
    expect(legendary).toBe(epic);
    expect(mythical).toBeGreaterThan(legendary ?? 0);
  });

  it('hides the portrait while waiting', () => {
    const { queryByText, rerender } = render(
      <TierReveal tier="mythical" waiting>
        <p>portrait</p>
      </TierReveal>,
    );
    expect(queryByText('portrait')).toBeNull();
    rerender(
      <TierReveal tier="mythical" waiting={false}>
        <p>portrait</p>
      </TierReveal>,
    );
    expect(queryByText('portrait')).not.toBeNull();
  });

  it('keeps only the portrait with reduced motion', () => {
    setReducedMotion(true);
    const { container, getByText } = render(
      <TierReveal tier="mythical" waiting={false}>
        <p>portrait</p>
      </TierReveal>,
    );
    expect(getByText('portrait')).toBeInTheDocument();
    expect(decorations(container)).toBe(0);
  });
});

describe('suspense', () => {
  it('applies to Legendary and Mythical only, never with reduced motion', () => {
    expect(TIERS.filter((tier) => hasSuspense(tier, false))).toEqual(['legendary', 'mythical']);
    expect(hasSuspense('mythical', true)).toBe(false);
    expect(hasSuspense(undefined, false)).toBe(false);
  });

  it('lasts SUSPENSE_MS once active, then ends for good', () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(({ active }) => useSuspense(active), {
      initialProps: { active: false },
    });
    expect(result.current).toBe(false);
    rerender({ active: true });
    expect(result.current).toBe(true);
    act(() => {
      vi.advanceTimersByTime(SUSPENSE_MS);
    });
    expect(result.current).toBe(false);
  });
});
