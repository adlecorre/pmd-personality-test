import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../hooks/useReducedMotion.ts';
import { createBackgroundRenderer } from './renderer.ts';
import styles from './Background.module.css';

/** A fixed moment of the animation for reduced motion: the yellow of the palette. */
const STILL_TIME = 3.5;

/**
 * Full-screen animated background. Pauses while the tab is hidden and shows a still
 * frame when the user prefers reduced motion.
 */
export function Background({ paused = false }: { paused?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let renderer;
    try {
      renderer = createBackgroundRenderer(canvas);
    } catch (error) {
      console.error(error);
      renderer = null;
    }
    if (!renderer) return; // The CSS background colour stays as a fallback.
    const r = renderer;

    const still = reducedMotion || paused;
    let frame = 0;
    let elapsed = still ? STILL_TIME : 0;
    let last: number | null = null;

    const loop = (now: number) => {
      if (last !== null) elapsed += Math.min(now - last, 100) / 1000; // no jump after a stall
      last = now;
      r.draw(elapsed);
      frame = requestAnimationFrame(loop);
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
    if (!document.hidden) start();

    return () => {
      stop();
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      r.destroy();
    };
  }, [reducedMotion, paused]);

  return <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />;
}
