import { AnimatePresence, motion } from 'motion/react';
import { STORAGE_KEYS } from '../app-config.ts';
import { GameBadges } from '../components/GameBadge.tsx';
import { ProgressBar } from '../components/ProgressBar.tsx';
import { QuestionPanel } from '../components/QuestionPanel.tsx';
import { ToolbarButton, TopBar } from '../components/TopBar.tsx';
import { QUESTION_COUNT } from '../domain/config.ts';
import { QUIZ } from '../domain/quiz-data.ts';
import type { Gender } from '../domain/types.ts';
import { isBoolean } from '../hooks/storage.ts';
import { usePersistentState } from '../hooks/usePersistentState.ts';
import { useReducedMotion } from '../hooks/useReducedMotion.ts';
import { currentQuestion, progress, type QuizState } from '../state/quiz-machine.ts';

type QuizPhase = Extract<QuizState, { phase: 'quiz' | 'gender' }>;

interface QuizScreenProps {
  state: QuizPhase;
  onAnswer: (index: number) => void;
  onGender: (gender: Gender) => void;
  onRestart: () => void;
  onHome: () => void;
}

const GENDER_LABELS: Record<Gender, string> = { male: 'Boy.', female: 'Girl.' };

/** The questions, one at a time, then the final gender question. */
export function QuizScreen({ state, onAnswer, onGender, onRestart, onHome }: QuizScreenProps) {
  const [showBadges, setShowBadges] = usePersistentState(STORAGE_KEYS.gameBadge, true, isBoolean);
  const reduced = useReducedMotion();
  const question = state.phase === 'quiz' ? currentQuestion(state) : null;
  const { answered, total } =
    state.phase === 'quiz'
      ? progress(state)
      : { answered: QUESTION_COUNT[state.mode], total: QUESTION_COUNT[state.mode] };

  return (
    <>
      <TopBar
        actions={
          <>
            {question && (
              <ToolbarButton
                pressed={showBadges}
                label="Show the game each question comes from"
                onClick={() => {
                  setShowBadges(!showBadges);
                }}
              >
                Tags
              </ToolbarButton>
            )}
            <ToolbarButton onClick={onRestart}>Restart</ToolbarButton>
            <ToolbarButton onClick={onHome}>Home</ToolbarButton>
          </>
        }
      >
        <ProgressBar answered={answered} total={total} />
      </TopBar>

      <div style={{ flex: 1 }} />

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={question?.id ?? 'gender'}
          initial={reduced ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -16 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
        >
          {question ? (
            <QuestionPanel
              text={[{ text: question.text }]}
              choices={question.answers.map((a) => a.text)}
              onConfirm={onAnswer}
              corner={showBadges ? <GameBadges games={question.games} /> : undefined}
            />
          ) : (
            <QuestionPanel
              text={[{ text: QUIZ.rules.final_question.text }]}
              choices={QUIZ.rules.final_question.answers.map((g) => GENDER_LABELS[g])}
              onConfirm={(index) => {
                const gender = QUIZ.rules.final_question.answers[index];
                if (gender) onGender(gender);
              }}
            />
          )}
        </motion.div>
      </AnimatePresence>
    </>
  );
}
