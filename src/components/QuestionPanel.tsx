import { useEffect, useId, type ReactNode } from 'react';
import { useReducedMotion } from '../hooks/useReducedMotion.ts';
import { useTypewriter } from '../hooks/useTypewriter.ts';
import { ChoiceList } from './ChoiceList.tsx';
import { DialogBox } from './DialogBox.tsx';
import { TypedText, plainText, type TextSegment } from './TypedText.tsx';
import styles from './QuestionPanel.module.css';

interface QuestionPanelProps {
  text: readonly TextSegment[];
  choices: readonly string[];
  /** A short line under each choice (home menu). */
  details?: readonly string[];
  /** Index of the choice that starts a new group (home menu). */
  separatorBefore?: number;
  onConfirm: (index: number) => void;
  /** Shown in the dialog's top corner (e.g. the game a question comes from). */
  corner?: ReactNode;
}

/** Skipping the typing effect: Space and Enter, like a click on the dialog. */
const SKIP_KEYS = new Set([' ', 'Enter']);

/**
 * One question: the text typed into a dialog box, then the answer menu.
 * Screen readers get the full question at once, as the radio group's label.
 */
export function QuestionPanel({
  text,
  choices,
  details,
  separatorBefore,
  onConfirm,
  corner,
}: QuestionPanelProps) {
  const labelId = useId();
  const full = plainText(text);
  const { count, done, finish } = useTypewriter(full, useReducedMotion());

  useEffect(() => {
    if (done) return;
    const onKey = (event: KeyboardEvent) => {
      if (!SKIP_KEYS.has(event.key) || event.repeat) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('[data-keep-keys]')) return; // let toolbar buttons work
      event.preventDefault();
      finish();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [done, finish]);

  return (
    <div className={styles.panel}>
      <DialogBox className={styles.dialog} onClick={done ? undefined : finish} showNext={!done}>
        {corner && <div className={styles.corner}>{corner}</div>}
        <p id={labelId} className="sr-only">
          {full}
        </p>
        <p className={styles.text}>
          <TypedText segments={text} count={count} />
        </p>
      </DialogBox>
      <DialogBox variant="menu" className={styles.menu} data-ready={done}>
        <ChoiceList
          choices={choices}
          details={details}
          separatorBefore={separatorBefore}
          onConfirm={onConfirm}
          labelledBy={labelId}
          active={done}
        />
      </DialogBox>
    </div>
  );
}
