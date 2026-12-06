import { QUESTION_COUNT, type QuizMode } from '../domain/config.ts';
import { EVERY_POOL } from '../domain/every-pool.ts';
import { motion } from 'motion/react';
import { PortraitParade } from '../components/PortraitParade.tsx';
import { QuestionPanel } from '../components/QuestionPanel.tsx';
import { useReducedMotion } from '../hooks/useReducedMotion.ts';
import { TopBar } from '../components/TopBar.tsx';
import { useI18n } from '../i18n/I18nContext.tsx';
import { Credits } from './Credits.tsx';
import styles from './Screens.module.css';

const MODES: readonly QuizMode[] = ['classic', 'full', 'every'];

export function HomeScreen({ onStart }: { onStart: (mode: QuizMode) => void }) {
  const { t, locale } = useI18n();
  const reduced = useReducedMotion();
  return (
    <>
      <TopBar />
      <div className={styles.hero}>
        {/* Drops in like a title screen, then floats. */}
        <motion.h1
          className={styles.title}
          initial={reduced ? false : { y: -60, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 220, damping: 13 }}
        >
          <span className={styles.kicker}>{t.kicker}</span>
          <span className={styles.titleText}>{t.title}</span>
        </motion.h1>
        <PortraitParade />
      </div>
      <QuestionPanel
        key={locale}
        text={[{ text: t.intro }]}
        choices={[
          t.modeClassic(QUESTION_COUNT.classic),
          t.modeFull(QUESTION_COUNT.full),
          t.modeEvery(QUESTION_COUNT.every),
        ]}
        details={[t.modeClassicDetail, t.modeFullDetail, t.modeEveryDetail(EVERY_POOL.length)]}
        // The games' two tests, then the All-Stars mode apart.
        separatorBefore={2}
        onConfirm={(index) => {
          onStart(MODES[index] ?? 'classic');
        }}
      />
      <Credits />
    </>
  );
}
