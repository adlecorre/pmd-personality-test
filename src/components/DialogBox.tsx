import type { HTMLAttributes, ReactNode } from 'react';
import styles from './DialogBox.module.css';

interface DialogBoxProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  /** Blinking arrow in the corner: "press to continue". */
  showNext?: boolean;
  variant?: 'text' | 'menu';
}

/** Rounded, light-bordered night-blue box, in the spirit of the games' dialogue windows. */
export function DialogBox({
  children,
  showNext = false,
  variant = 'text',
  className,
  ...rest
}: DialogBoxProps) {
  return (
    <div className={[styles.box, styles[variant], className].filter(Boolean).join(' ')} {...rest}>
      {children}
      {showNext && <span className={styles.next} aria-hidden="true" />}
    </div>
  );
}
