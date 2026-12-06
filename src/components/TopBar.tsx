import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { faVolumeHigh, faVolumeXmark } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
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
          // The accessible name starts with the visible text ("FR"), as voice control expects.
          label={`${t.switchLanguage}, ${t.switchLanguageLabel}`}
          lang={locale === 'en' ? 'fr' : 'en'}
          onClick={() => {
            setLocale(locale === 'en' ? 'fr' : 'en');
          }}
        >
          {t.switchLanguage}
        </ToolbarButton>
        <ToolbarButton
          pressed={enabled}
          icon={enabled ? faVolumeHigh : faVolumeXmark}
          text="hidden"
          hint={enabled ? t.soundOn : t.soundOff}
          onClick={() => {
            setEnabled(!enabled);
          }}
        >
          {t.sound}
        </ToolbarButton>
      </div>
    </header>
  );
}

interface ToolbarButtonProps {
  /** The button's text, and its accessible name unless `label` is given. */
  children: string;
  onClick: () => void;
  /** Toggle buttons expose their state; plain buttons leave it undefined. */
  pressed?: boolean;
  /** Accessible name, when the visible text is not enough. */
  label?: string;
  /** Language of the label, when it differs from the page's. */
  lang?: string;
  icon?: IconDefinition;
  /** With an icon, the text can be kept for screen readers only, always or on narrow screens. */
  text?: 'visible' | 'narrow-hidden' | 'hidden';
  /** Tooltip. Defaults to the text when the text is not shown. */
  hint?: string;
}

export function ToolbarButton({
  children,
  onClick,
  pressed,
  label,
  lang,
  icon,
  text = 'visible',
  hint,
}: ToolbarButtonProps) {
  const textClass = { visible: undefined, 'narrow-hidden': styles.narrowHidden, hidden: 'sr-only' };
  return (
    <button
      type="button"
      className={styles.button}
      onClick={onClick}
      aria-pressed={pressed}
      aria-label={label}
      lang={lang}
      title={hint ?? (text === 'visible' ? undefined : children)}
      data-pressed={pressed}
    >
      {icon && <FontAwesomeIcon icon={icon} className={styles.icon} />}
      <span className={textClass[text]}>{children}</span>
    </button>
  );
}
