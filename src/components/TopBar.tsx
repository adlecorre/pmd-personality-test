import type { ReactNode } from 'react';
import { useSound } from '../audio/SoundContext.tsx';
import { useI18n } from '../i18n/I18nContext.tsx';
import styles from './TopBar.module.css';

interface TopBarProps {
  /** Left side: progress bar, title, ... */
  children?: ReactNode;
  /** Extra buttons before the language and sound switches. */
  actions?: ReactNode;
}

/** Header with the always-visible language and sound switches. */
export function TopBar({ children, actions }: TopBarProps) {
  const { enabled, setEnabled } = useSound();
  const { locale, setLocale, t } = useI18n();
  return (
    <header className={styles.bar} data-keep-keys>
      <div className={styles.main}>{children}</div>
      <div className={styles.actions}>
        {actions}
        <ToolbarButton
          label={t.switchLanguageLabel}
          lang={locale === 'en' ? 'fr' : 'en'}
          onClick={() => {
            setLocale(locale === 'en' ? 'fr' : 'en');
          }}
        >
          {t.switchLanguage}
        </ToolbarButton>
        <ToolbarButton
          pressed={enabled}
          onClick={() => {
            setEnabled(!enabled);
          }}
          label={t.sound}
        >
          {enabled ? t.soundOn : t.soundOff}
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
  /** Accessible name, when the visible text is not enough. */
  label?: string;
  /** Language of the label, when it differs from the page's. */
  lang?: string;
}

export function ToolbarButton({ children, onClick, pressed, label, lang }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      className={styles.button}
      onClick={onClick}
      aria-pressed={pressed}
      aria-label={label}
      lang={lang}
      data-pressed={pressed}
    >
      {children}
    </button>
  );
}
