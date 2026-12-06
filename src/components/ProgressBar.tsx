import { useI18n } from '../i18n/I18nContext.tsx';
import styles from './ProgressBar.module.css';

/** Questions answered so far; follow-ups do not count. */
export function ProgressBar({ answered, total }: { answered: number; total: number }) {
  const { t } = useI18n();
  const current = Math.min(answered + 1, total);
  return (
    <div className={styles.wrap}>
      <span className={styles.label} aria-hidden="true">
        {current}/{total}
      </span>
      <div
        className={styles.track}
        role="progressbar"
        aria-label={t.progress}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={answered}
        aria-valuetext={t.progressText(current, total)}
      >
        <div className={styles.fill} style={{ width: `${(answered / total) * 100}%` }} />
      </div>
    </div>
  );
}
