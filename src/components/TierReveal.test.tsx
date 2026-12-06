// @vitest-environment jsdom
import { act, render, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TIERS } from '../domain/every-pool.ts';
import { TierReveal, suspenseMs, useSuspense } from './TierReveal.tsx';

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
    expect(counts[0]).toBe(0);
    for (let i = 1; i < counts.length; i++) {
      expect(counts[i], TIERS[i]).toBeGreaterThan(counts[i - 1] ?? 0);
    }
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
    expect(TIERS.filter((tier) => suspenseMs(tier, false) > 0)).toEqual(['legendary', 'mythical']);
    expect(suspenseMs('mythical', false)).toBeGreaterThan(suspenseMs('legendary', false));
    expect(suspenseMs('mythical', true)).toBe(0);
    expect(suspenseMs(undefined, false)).toBe(0);
  });

  it('lasts its length once started, then ends for good', () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(({ ms }) => useSuspense(ms), {
      initialProps: { ms: 0 },
    });
    expect(result.current).toBe(false);
    rerender({ ms: 1500 });
    expect(result.current).toBe(true);
    act(() => {
      vi.advanceTimersByTime(1499);
    });
    expect(result.current).toBe(true);
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current).toBe(false);
  });
});
