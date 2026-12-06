import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Fragment, useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { useSound } from '../audio/SoundContext.tsx';
import styles from './ChoiceList.module.css';

interface ChoiceListProps {
  choices: readonly string[];
  /** A short line under each choice, read as its description. */
  details?: readonly string[] | undefined;
  onConfirm: (index: number) => void;
  /** Id of the element naming the group (the question). */
  labelledBy?: string;
  /** Accessible name, when no element names the group. */
  label?: string;
  /** False while the question is still being typed: choices are shown but inert. */
  active: boolean;
  /** An answer to pick (radio group, the default) or a list of commands (menu). */
  kind?: 'radiogroup' | 'menu';
  /** A column with the cursor (default), or a row of buttons with an icon each. */
  layout?: 'column' | 'row';
  /** One icon per choice, shown in the row layout. */
  icons?: readonly IconDefinition[];
  /** Index of the choice that starts a new group: a line is drawn above it (column layout). */
  separatorBefore?: number | undefined;
}

/**
 * Menu with a triangular cursor, as in the games. Arrow keys move the cursor, Enter or
 * Space confirms; a click or tap confirms directly. Exposed as a radio group for answers,
 * or as a menu for commands.
 */
export function ChoiceList({
  choices,
  details,
  onConfirm,
  labelledBy,
  label,
  active,
  kind = 'radiogroup',
  layout = 'column',
  icons,
  separatorBefore,
}: ChoiceListProps) {
  const [selected, setSelected] = useState(0);
  const detailId = useId();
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
      role={kind}
      aria-labelledby={labelledBy}
      aria-label={label}
      className={styles.list}
      data-active={active}
      data-layout={layout}
      onKeyDown={onKeyDown}
    >
      {choices.map((choice, index) => (
        <Fragment key={index}>
          {index === separatorBefore && <span className={styles.separator} aria-hidden="true" />}
          <button
            ref={(el) => {
              refs.current[index] = el;
            }}
            type="button"
            role={kind === 'menu' ? 'menuitem' : 'radio'}
            aria-checked={kind === 'menu' ? undefined : index === selected}
            data-selected={index === selected}
            tabIndex={index === selected ? 0 : -1}
            aria-describedby={details?.[index] ? `${detailId}-${String(index)}` : undefined}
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
            {layout === 'row' && icons?.[index] ? (
              <FontAwesomeIcon icon={icons[index]} className={styles.icon} aria-hidden="true" />
            ) : (
              <span className={styles.cursor} aria-hidden="true" />
            )}
            {details?.[index] ? (
              <span className={styles.label}>
                {choice}
                <span
                  id={`${detailId}-${String(index)}`}
                  className={styles.detail}
                  aria-hidden="true" /* read as the description, not in the name */
                >
                  {details[index]}
                </span>
              </span>
            ) : (
              choice
            )}
          </button>
        </Fragment>
      ))}
    </div>
  );
}
