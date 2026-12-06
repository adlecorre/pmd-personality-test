import { useI18n } from '../i18n/I18nContext.tsx';
import styles from './Screens.module.css';

export function Credits() {
  const { t } = useI18n();
  return (
    <footer className={styles.credits}>
      <p>{t.creditsDisclaimer}</p>
      <p>
        {t.creditsFont} {t.creditsQuestions}
      </p>
      <p>{t.creditsPortraits}</p>
    </footer>
  );
}
