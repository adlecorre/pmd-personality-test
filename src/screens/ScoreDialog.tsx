import { faXmark } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { motion } from 'motion/react';
import { useEffect, useRef } from 'react';
import { DialogBox } from '../components/DialogBox.tsx';
import type { Score } from '../domain/scoring.ts';
import type { Nature } from '../domain/types.ts';
import { useReducedMotion } from '../hooks/useReducedMotion.ts';
import { useI18n } from '../i18n/I18nContext.tsx';
import { ScoreChart } from './ScoreChart.tsx';
import styles from './Screens.module.css';

/**
 * The score chart in a modal window over the result, so the result keeps its place.
 * Escape, the close button or a click on the backdrop closes it; focus goes to the close
 * button on opening and back to the opener on closing (the caller's menu refocuses).
 */
export function ScoreDialog({
  score,
  winner,
  onClose,
}: {
  score: Score;
  winner: Nature;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const reduced = useReducedMotion();
  const close = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    close.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  return (
    <div className={styles.backdrop} onClick={onClose} data-keep-keys>
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={t.scoreDetails}
        className={styles.scoreWindow}
        initial={reduced ? false : { opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        onClick={(event) => {
          event.stopPropagation();
        }}
        onKeyDown={(event) => {
          // Keep Tab inside the window: the close button is its only control.
          if (event.key === 'Tab') {
            event.preventDefault();
            close.current?.focus();
          }
        }}
      >
        <DialogBox className={styles.scores}>
          <button
            ref={close}
            type="button"
            className={styles.close}
            aria-label={t.back}
            onClick={onClose}
          >
            <FontAwesomeIcon icon={faXmark} />
          </button>
          <ScoreChart score={score} winner={winner} />
        </DialogBox>
      </motion.div>
    </div>
  );
}
