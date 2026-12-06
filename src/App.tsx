import { useEffect, useReducer } from 'react';
import { SoundProvider } from './audio/SoundContext.tsx';
import { Background } from './background/Background.tsx';
import type { QuizMode } from './domain/config.ts';
import { randomSeed } from './domain/rng.ts';
import { encodeResult, resultFromUrl, urlWithResult } from './domain/share.ts';
import { I18nProvider } from './i18n/I18nContext.tsx';
import { HomeScreen } from './screens/HomeScreen.tsx';
import { QuizScreen } from './screens/QuizScreen.tsx';
import { RevealScreen } from './screens/RevealScreen.tsx';
import { initialState, quizReducer, type QuizState } from './state/quiz-machine.ts';
import styles from './App.module.css';

/** A shared link (`?r=Hardy-male`) opens straight on the reveal. */
function initFromUrl(): QuizState {
  const shared = typeof window === 'undefined' ? null : resultFromUrl(window.location.href);
  return shared ? { phase: 'reveal', result: shared, mode: null, score: null } : initialState;
}

export function App() {
  const [state, dispatch] = useReducer(quizReducer, undefined, initFromUrl);

  // Keep the address bar in sync: it holds the result only while it is on screen.
  const shownResult = state.phase === 'reveal' ? state.result : null;
  useEffect(() => {
    const url = urlWithResult(window.location.href, shownResult);
    if (url !== window.location.href) window.history.replaceState(null, '', url);
  }, [shownResult]);

  const start = (mode: QuizMode) => {
    dispatch({ type: 'start', mode, seed: randomSeed() });
  };
  const home = () => {
    dispatch({ type: 'home' });
  };

  return (
    <I18nProvider>
      <SoundProvider>
        <Background />
        <main className={styles.layout}>
          {state.phase === 'home' && <HomeScreen onStart={start} />}
          {(state.phase === 'quiz' || state.phase === 'gender') && (
            <QuizScreen
              state={state}
              onAnswer={(index) => {
                dispatch({ type: 'answer', index });
              }}
              onGender={(gender) => {
                dispatch({ type: 'chooseGender', gender });
              }}
              onRestart={() => {
                start(state.mode);
              }}
              onHome={home}
            />
          )}
          {state.phase === 'reveal' && (
            <RevealScreen
              key={encodeResult(state.result)}
              result={state.result}
              mode={state.mode}
              score={state.score}
              onReplay={start}
              onHome={home}
            />
          )}
        </main>
      </SoundProvider>
    </I18nProvider>
  );
}
