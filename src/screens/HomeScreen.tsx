import { QUESTION_COUNT, type QuizMode } from '../domain/config.ts';
import { QuestionPanel } from '../components/QuestionPanel.tsx';
import { TopBar } from '../components/TopBar.tsx';
import { useI18n } from '../i18n/I18nContext.tsx';
import { Credits } from './Credits.tsx';
import styles from './Screens.module.css';

const MODES: readonly QuizMode[] = ['classic', 'full'];

export function HomeScreen({ onStart }: { onStart: (mode: QuizMode) => void }) {
  const { t, locale } = useI18n();
  return (
    <>
      <TopBar />
      <div className={styles.hero}>
        <h1 className={styles.title}>
          <span className={styles.kicker}>{t.kicker}</span>
          {t.title}
        </h1>
      </div>
      <QuestionPanel
        key={locale}
        text={[{ text: t.intro(QUESTION_COUNT.classic, QUESTION_COUNT.full) }]}
        choices={[t.modeClassic(QUESTION_COUNT.classic), t.modeFull(QUESTION_COUNT.full)]}
        onConfirm={(index) => {
          onStart(MODES[index] ?? 'classic');
        }}
      />
      <Credits />
    </>
  );
}
