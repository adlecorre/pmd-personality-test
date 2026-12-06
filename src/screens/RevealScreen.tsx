import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { DialogBox } from '../components/DialogBox.tsx';
import { Portrait, portraitSrc } from '../components/Portrait.tsx';
import { ChoiceList } from '../components/ChoiceList.tsx';
import { TierReveal, suspenseMs, useSuspense } from '../components/TierReveal.tsx';
import { TopBar } from '../components/TopBar.tsx';
import { TypedText, plainText, type TextSegment } from '../components/TypedText.tsx';
import type { QuizMode } from '../domain/config.ts';
import type { QuizResult, Score } from '../domain/scoring.ts';
import { urlWithResult } from '../domain/share.ts';
import { useReducedMotion } from '../hooks/useReducedMotion.ts';
import { useTypewriter } from '../hooks/useTypewriter.ts';
import { natureName } from '../i18n/content.ts';
import { useI18n } from '../i18n/I18nContext.tsx';
import type { Locale } from '../i18n/locale.ts';
import type { Messages } from '../i18n/messages.ts';
import { resultPokemonName } from '../i18n/names.ts';
import { NATURE_TEXT } from '../i18n/natures-text.ts';
import { Credits } from './Credits.tsx';
import { ScoreChart } from './ScoreChart.tsx';
import styles from './Screens.module.css';

interface RevealScreenProps {
  result: QuizResult;
  /** Null when opened from a shared link. */
  mode: QuizMode | null;
  score: Score | null;
  onReplay: (mode: QuizMode) => void;
  onHome: () => void;
}

/** The pages of the reveal, typed one after the other. */
function pagesFor(result: QuizResult, locale: Locale, t: Messages): TextSegment[][] {
  return [
    t.revealNature(natureName(result.nature, locale)),
    ...NATURE_TEXT[locale][result.nature].map((line) => [{ text: line }]),
    t.revealPokemon(resultPokemonName(result, locale)),
  ];
}

type Status = 'idle' | 'shared' | 'copied' | 'failed';

/**
 * Staged reveal: a fade, the nature, its portrait in words, then the Pokémon.
 * Click, Space or Enter skips the typing, then moves to the next page.
 * The whole result is announced to screen readers at once.
 */
export function RevealScreen({ result, mode, score, onReplay, onHome }: RevealScreenProps) {
  const reduced = useReducedMotion();
  const { locale, t } = useI18n();
  const pages = pagesFor(result, locale, t);
  const nature = natureName(result.nature, locale);
  const pokemon = resultPokemonName(result, locale);
  const tier = result.every && {
    id: result.every.tier,
    label: t.tierLabel(t.tiers[result.every.tier]),
  };
  const [page, setPage] = useState(0);
  const [view, setView] = useState<'story' | 'scores'>('story');
  const [shareStatus, setShareStatus] = useState<Status>('idle');
  const lastPage = page === pages.length - 1;
  // Legendary and Mythical: a pause before the last page, so the name is not typed early.
  const waiting = useSuspense(lastPage ? suspenseMs(tier?.id, reduced) : 0);
  const segments = waiting ? [] : (pages[page] ?? []);
  const { count, done, finish } = useTypewriter(plainText(segments), reduced);
  const finished = lastPage && done && !waiting;

  const advance = () => {
    if (!done) finish();
    else if (!lastPage) setPage(page + 1);
  };

  useEffect(() => {
    if (finished) return;
    const onKey = (event: KeyboardEvent) => {
      if ((event.key !== 'Enter' && event.key !== ' ') || event.repeat) return;
      if ((event.target as HTMLElement | null)?.closest('[data-keep-keys]')) return;
      event.preventDefault();
      if (!done) finish();
      else setPage((p) => Math.min(p + 1, pages.length - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [finished, done, finish, pages.length]);

  const share = async () => {
    const url = urlWithResult(window.location.href, result);
    const text = t.shareText(nature, pokemon);
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ title: t.shareTitle, text, url });
        setShareStatus('shared');
      } else {
        await navigator.clipboard.writeText(url);
        setShareStatus('copied');
      }
    } catch (error) {
      // Closing the share sheet is not a failure.
      if (error instanceof DOMException && error.name === 'AbortError') return;
      setShareStatus('failed');
    }
  };

  const fullText = pages.map(plainText).join(' ');

  const actions: { label: string; run: () => void }[] = [
    ...(score
      ? [
          {
            label: view === 'scores' ? t.back : t.scoreDetails,
            run: () => {
              setView(view === 'scores' ? 'story' : 'scores');
            },
          },
        ]
      : []),
    {
      label: t.share,
      run: () => {
        void share();
      },
    },
    ...(mode
      ? [
          {
            label: t.playAgain,
            run: () => {
              onReplay(mode);
            },
          },
          { label: t.changeMode, run: onHome },
        ]
      : [{ label: t.takeTest, run: onHome }]),
  ];

  return (
    <>
      <TopBar />
      {/* Everything at once for screen readers; the typed dialog is decorative for them. */}
      <p role="status" className="sr-only">
        {t.resultStatus(nature)} {fullText} {tier?.label}
      </p>

      {!reduced && (
        <motion.div
          className={styles.flash}
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 1.2, ease: 'easeOut' }}
          aria-hidden="true"
        />
      )}

      <div className={styles.revealStage}>
        <AnimatePresence>
          {lastPage &&
            view === 'story' &&
            (tier ? (
              <TierReveal key="portrait" tier={tier.id} waiting={waiting}>
                <Portrait src={portraitSrc(result)} name={pokemon} tier={tier} />
              </TierReveal>
            ) : (
              <Portrait key="portrait" src={portraitSrc(result)} name={pokemon} />
            ))}
        </AnimatePresence>
        {view === 'scores' && score && (
          <DialogBox className={styles.scores}>
            <ScoreChart score={score} winner={result.nature} />
          </DialogBox>
        )}
      </div>

      <div className={styles.revealPanel}>
        {view === 'story' && (
          <DialogBox
            className={styles.revealDialog}
            showNext={!finished}
            onClick={finished ? undefined : advance}
            aria-hidden="true"
          >
            <p>
              <TypedText segments={segments} count={count} />
            </p>
          </DialogBox>
        )}
        {/* Always laid out, shown once the text is done: nothing moves when it appears. */}
        <DialogBox
          variant="menu"
          className={`${styles.revealMenu} ${finished ? '' : styles.waitingMenu}`}
          aria-hidden={!finished}
          inert={!finished}
        >
          <ChoiceList
            kind="menu"
            label={t.actions}
            active={finished}
            choices={actions.map((action) => action.label)}
            onConfirm={(index) => {
              actions[index]?.run();
            }}
          />
          <p role="status" className={styles.shareStatus}>
            {shareStatus === 'copied' && t.linkCopied}
            {shareStatus === 'failed' && t.shareFailed}
          </p>
        </DialogBox>
      </div>
      <Credits />
    </>
  );
}
