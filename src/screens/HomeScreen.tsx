import { QUESTION_COUNT, type QuizMode } from '../domain/config.ts';
import { QuestionPanel } from '../components/QuestionPanel.tsx';
import { TopBar } from '../components/TopBar.tsx';
import { Credits } from './Credits.tsx';
import styles from './Screens.module.css';

const MODES: readonly QuizMode[] = ['classic', 'full'];

const INTRO = [
  { text: 'Welcome! Before your adventure begins, answer a few questions honestly. ' },
  { text: `The classic test asks ${QUESTION_COUNT.classic} questions, like the games. ` },
  { text: `The full test asks ${QUESTION_COUNT.full}, for a more reliable result.` },
];

export function HomeScreen({ onStart }: { onStart: (mode: QuizMode) => void }) {
  return (
    <>
      <TopBar />
      <div className={styles.hero}>
        <h1 className={styles.title}>
          <span className={styles.kicker}>Pokémon Mystery Dungeon</span>
          Personality Test
        </h1>
      </div>
      <QuestionPanel
        text={INTRO}
        choices={[
          `Classic (${QUESTION_COUNT.classic} questions)`,
          `Full (${QUESTION_COUNT.full} questions)`,
        ]}
        onConfirm={(index) => {
          onStart(MODES[index] ?? 'classic');
        }}
      />
      <Credits />
    </>
  );
}
