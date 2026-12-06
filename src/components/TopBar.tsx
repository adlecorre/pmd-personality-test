import type { ReactNode } from 'react';
import { useSound } from '../audio/SoundContext.tsx';
import styles from './TopBar.module.css';

interface TopBarProps {
  /** Left side: progress bar, title, ... */
  children?: ReactNode;
  /** Extra buttons before the sound switch. */
  actions?: ReactNode;
}

/** Header with the always-visible sound switch. */
export function TopBar({ children, actions }: TopBarProps) {
  const { enabled, setEnabled } = useSound();
  return (
    <header className={styles.bar} data-keep-keys>
      <div className={styles.main}>{children}</div>
      <div className={styles.actions}>
        {actions}
        <ToolbarButton
          pressed={enabled}
          onClick={() => {
            setEnabled(!enabled);
          }}
          label="Sound"
        >
          {enabled ? 'Sound on' : 'Sound off'}
        </ToolbarButton>
      </div>
    </header>
  );
}

interface ToolbarButtonProps {
  children: ReactNode;
  onClick: () => void;
  /** Toggle buttons expose their state; plain buttons leave it undefined. */
  pressed?: boolean;
  /** Accessible name for toggles, whose visible text includes the state. */
  label?: string;
}

export function ToolbarButton({ children, onClick, pressed, label }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      className={styles.button}
      onClick={onClick}
      aria-pressed={pressed}
      aria-label={label}
      data-pressed={pressed}
    >
      {children}
    </button>
  );
}
