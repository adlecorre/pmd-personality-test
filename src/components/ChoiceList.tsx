import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useSound } from '../audio/SoundContext.tsx';
import styles from './ChoiceList.module.css';

interface ChoiceListProps {
  choices: readonly string[];
  onConfirm: (index: number) => void;
  /** Id of the element naming the group (the question). */
  labelledBy: string;
  /** False while the question is still being typed: choices are shown but inert. */
  active: boolean;
}

/**
 * Answer menu with a triangular cursor. Arrow keys move the cursor, Enter or Space
 * confirms; a click or tap confirms directly. Exposed as a radio group.
 */
export function ChoiceList({ choices, onConfirm, labelledBy, active }: ChoiceListProps) {
  const [selected, setSelected] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const { playSfx } = useSound();

  // Focus the cursor's option as soon as the menu becomes usable.
  useEffect(() => {
    if (active) refs.current[selected]?.focus();
  }, [active, selected]);

  const move = (delta: number) => {
    const next = (selected + delta + choices.length) % choices.length;
    if (next !== selected) playSfx('move');
    setSelected(next);
  };

  const confirm = (index: number) => {
    if (!active) return;
    playSfx('confirm');
    onConfirm(index);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (!active) return;
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowRight':
        move(1);
        break;
      case 'ArrowUp':
      case 'ArrowLeft':
        move(-1);
        break;
      case 'Home':
        setSelected(0);
        break;
      case 'End':
        setSelected(choices.length - 1);
        break;
      case 'Enter':
      case ' ':
        confirm(selected);
        break;
      default:
        return;
    }
    event.preventDefault();
  };

  return (
    <div
      role="radiogroup"
      aria-labelledby={labelledBy}
      className={styles.list}
      data-active={active}
      onKeyDown={onKeyDown}
    >
      {choices.map((choice, index) => (
        <button
          key={index}
          ref={(el) => {
            refs.current[index] = el;
          }}
          type="button"
          role="radio"
          aria-checked={index === selected}
          tabIndex={index === selected ? 0 : -1}
          aria-disabled={!active}
          className={styles.choice}
          onClick={() => {
            setSelected(index);
            confirm(index);
          }}
          onPointerEnter={(event) => {
            if (active && event.pointerType === 'mouse' && index !== selected) {
              setSelected(index);
              playSfx('move');
            }
          }}
        >
          <span className={styles.cursor} aria-hidden="true" />
          {choice}
        </button>
      ))}
    </div>
  );
}
