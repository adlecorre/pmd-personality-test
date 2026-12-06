import { useCallback, useEffect, useState } from 'react';

/** Delay before showing the character after `previous`: longer after punctuation. */
function delayAfter(previous: string | undefined): number {
  if (previous === undefined) return 150;
  if ('.!?'.includes(previous)) return 160;
  if (previous === ',') return 80;
  return 24;
}

/**
 * Reveals `text` one character at a time. `finish()` shows everything at once
 * (click, Space or Enter). With `instant`, the text is complete from the start.
 */
export function useTypewriter(text: string, instant: boolean) {
  const [state, setState] = useState({ text, count: 0 });

  // A new text restarts the effect (adjusting state during render, not in an effect).
  let count = state.count;
  if (state.text !== text) {
    count = 0;
    setState({ text, count });
  }

  const done = instant || count >= text.length;

  useEffect(() => {
    if (done) return;
    const id = window.setTimeout(
      () => {
        setState((s) => (s.text === text ? { text, count: s.count + 1 } : s));
      },
      delayAfter(text[count - 1]),
    );
    return () => {
      window.clearTimeout(id);
    };
  }, [text, count, done]);

  const finish = useCallback(() => {
    setState({ text, count: text.length });
  }, [text]);

  return { count: done ? text.length : count, done, finish };
}
