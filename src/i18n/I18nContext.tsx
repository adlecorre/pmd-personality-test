import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { STORAGE_KEYS } from '../app-config.ts';
import { usePersistentState } from '../hooks/usePersistentState.ts';
import { detectLocale, isLocale, type Locale } from './locale.ts';
import { MESSAGES, type Messages } from './messages.ts';

interface I18nApi {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: Messages;
}

const I18nContext = createContext<I18nApi>({
  locale: 'en',
  setLocale: () => undefined,
  t: MESSAGES.en,
});

const browserLocale = (): Locale =>
  typeof navigator === 'undefined' ? 'en' : detectLocale(navigator.languages);

/**
 * Current language: the visitor's choice if any (remembered), otherwise the browser's.
 * Keeps <html lang> and the document title in step.
 */
export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = usePersistentState(STORAGE_KEYS.locale, browserLocale(), isLocale);
  const t = MESSAGES[locale];

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = t.documentTitle;
  }, [locale, t]);

  const api = useMemo(() => ({ locale, setLocale, t }), [locale, setLocale, t]);
  return <I18nContext.Provider value={api}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nApi {
  return useContext(I18nContext);
}
