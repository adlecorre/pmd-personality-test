// Global test setup. DOM matchers are only meaningful in jsdom test files,
// which opt in with `// @vitest-environment jsdom`.
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

if (typeof window !== 'undefined') {
  // Unmount rendered trees between tests (automatic only with Vitest globals).
  afterEach(() => {
    cleanup();
  });

  // jsdom lacks these browser APIs. Reduced motion is reported as on, so text is not
  // typed out character by character and animations are skipped in component tests.
  window.matchMedia = (query: string) =>
    ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }) as unknown as MediaQueryList;

  window.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };

  // No WebGL in jsdom: the background falls back to its CSS colour.
  HTMLCanvasElement.prototype.getContext = (() =>
    null) as typeof HTMLCanvasElement.prototype.getContext;
}
