import styles from './TypedText.module.css';

export interface TextSegment {
  readonly text: string;
  /** Highlighted, like names in the games' dialogue. */
  readonly em?: boolean;
}

export const plainText = (segments: readonly TextSegment[]) => segments.map((s) => s.text).join('');

/**
 * Shows the first `count` characters of `segments`. The rest is laid out but invisible,
 * so the box never reflows while typing. Hidden from assistive technology: callers
 * provide the full text separately, available immediately.
 */
export function TypedText({
  segments,
  count,
}: {
  segments: readonly TextSegment[];
  count: number;
}) {
  // Offset of each segment in the full text.
  const starts = segments.map((_, i) =>
    segments.slice(0, i).reduce((sum, s) => sum + s.text.length, 0),
  );
  return (
    <span aria-hidden="true" className={styles.text}>
      {segments.map((segment, i) => {
        const shown = segment.text.slice(0, Math.max(0, count - (starts[i] ?? 0)));
        const hidden = segment.text.slice(shown.length);
        return (
          <span key={i} className={segment.em ? styles.em : undefined}>
            {shown}
            {hidden && <span className={styles.hidden}>{hidden}</span>}
          </span>
        );
      })}
    </span>
  );
}
