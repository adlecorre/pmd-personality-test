import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../hooks/useReducedMotion.ts';
import { createBackgroundRenderer, STILL_TIME, type BackgroundRenderer } from './renderer.ts';
import styles from './Background.module.css';

/** The background moves slowly: 30 frames per second look the same and halve the work. */
const FRAME_MS = 1000 / 30;

/** Starts work once the page is idle (after the first paint), or after `timeout` ms at most. */
function whenIdle(callback: () => void, timeout = 600): () => void {
  if (typeof window.requestIdleCallback === 'function') {
    const id = window.requestIdleCallback(callback, { timeout });
    return () => {
      window.cancelIdleCallback(id);
    };
  }
  const id = window.setTimeout(callback, 200);
  return () => {
    window.clearTimeout(id);
  };
}

/**
 * Full-screen animated background. A still image of the first frame
 * (public/background-tile.webp, from scripts/make-background-poster.ts) shows at once; the
 * WebGL animation is set up once the page is idle and fades in over it. Without WebGL the
 * still image stays. Pauses while the tab is hidden and stays still with reduced motion.
 */
export function Background({ paused = false }: { paused?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = useReducedMotion();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    let renderer: BackgroundRenderer | null = null;
    let teardown: (() => void) | null = null;

    const run = (r: BackgroundRenderer) => {
      const still = reducedMotion || paused;
      let frame = 0;
      let elapsed = STILL_TIME;
      let last: number | null = null;
      let lastDraw = 0;

      const loop = (now: number) => {
        frame = requestAnimationFrame(loop);
        if (now - lastDraw < FRAME_MS - 1) return;
        lastDraw = now;
        if (last !== null) elapsed += Math.min(now - last, 100) / 1000; // no jump after a stall
        last = now;
        r.draw(elapsed);
      };
      const start = () => {
        if (still || frame) return;
        last = null;
        frame = requestAnimationFrame(loop);
      };
      const stop = () => {
        cancelAnimationFrame(frame);
        frame = 0;
      };
      const onVisibility = () => {
        if (document.hidden) stop();
        else start();
      };
      const observer = new ResizeObserver(() => {
        r.resize();
        r.draw(elapsed);
      });

      observer.observe(canvas);
      document.addEventListener('visibilitychange', onVisibility);
      r.draw(elapsed);
      setReady(true);
      if (!document.hidden) start();

      teardown = () => {
        stop();
        observer.disconnect();
        document.removeEventListener('visibilitychange', onVisibility);
      };
    };

    const cancelIdle = whenIdle(() => {
      createBackgroundRenderer(canvas).then(
        (r) => {
          renderer = r;
          if (cancelled) r?.destroy();
          else if (r) run(r); // null: no WebGL, the still image stays
        },
        (error: unknown) => {
          console.error(error);
        },
      );
    });

    return () => {
      cancelled = true;
      cancelIdle();
      teardown?.();
      renderer?.destroy();
    };
  }, [reducedMotion, paused]);

  return (
    <div className={styles.poster} aria-hidden="true">
      <canvas ref={canvasRef} className={styles.canvas} data-ready={ready} />
    </div>
  );
}
