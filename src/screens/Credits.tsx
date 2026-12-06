import { faCircleInfo } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useRef } from 'react';
import { useI18n } from '../i18n/I18nContext.tsx';
import styles from './Screens.module.css';

/** Credits and legal notice, folded into a small link at the bottom of the page. */
export function Credits() {
  const { t } = useI18n();
  const details = useRef<HTMLDetailsElement>(null);
  return (
    <footer className={styles.credits} data-keep-keys>
      <details
        ref={details}
        onKeyDown={(event) => {
          if (event.key !== 'Escape' || !details.current?.open) return;
          details.current.open = false;
          details.current.querySelector('summary')?.focus();
        }}
      >
        <summary>
          <FontAwesomeIcon icon={faCircleInfo} /> {t.credits}
        </summary>
        <div className={styles.creditsPanel}>
          <p>{t.creditsDisclaimer}</p>
          <p>{t.creditsQuestions}</p>
          <p>{t.creditsPortraits}</p>
          <p>
            {t.creditsFont} {t.creditsIcons}
          </p>
        </div>
      </details>
    </footer>
  );
}
