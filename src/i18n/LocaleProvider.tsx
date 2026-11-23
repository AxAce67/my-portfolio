'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { I18nextProvider } from 'react-i18next';
import { createLocaleI18n, localeResourceKeys } from '@/i18n/config';
import { loadClientMessages } from '@/i18n/loadMessages';
import { defaultLocale, type AppLocale } from '@/i18n/locales';

type LocaleContextValue = {
  locale: AppLocale;
  setLocale: (locale: AppLocale) => void;
};

const LocaleContext = createContext<LocaleContextValue>({
  locale: defaultLocale,
  setLocale: () => {},
});

type Props = {
  children: ReactNode;
  initialLocale: AppLocale;
  // this locale's strings (English filled in), sent by the server layout
  messages: Record<string, unknown>;
};

export function LocaleProvider({ children, initialLocale, messages }: Props) {
  const [i18n] = useState(() => createLocaleI18n(initialLocale, messages));
  const [locale, setLocaleState] = useState<AppLocale>(initialLocale);

  const addBundles = useCallback(
    (target: AppLocale, bundles: Record<string, unknown>) => {
      for (const key of localeResourceKeys(target)) {
        for (const [ns, bundle] of Object.entries(bundles)) {
          i18n.addResourceBundle(key, ns, bundle, true, true);
        }
      }
    },
    [i18n],
  );

  const setLocale = useCallback(
    (nextLocale: AppLocale) => {
      setLocaleState(nextLocale);
      document.documentElement.lang = nextLocale;
      if (i18n.language === nextLocale) return;
      // only the page's own language is loaded up front; fetch another one
      // the first time it is picked, then switch
      if (i18n.hasResourceBundle(nextLocale, 'Navigation')) {
        void i18n.changeLanguage(nextLocale);
        return;
      }
      void loadClientMessages(nextLocale).then((bundles) => {
        addBundles(nextLocale, bundles);
        void i18n.changeLanguage(nextLocale);
      });
    },
    [i18n, addBundles],
  );

  useEffect(() => {
    // the layout re-rendered for another locale (e.g. a link to /en): its
    // strings came with it
    addBundles(initialLocale, messages);
    setLocale(initialLocale);
  }, [initialLocale, messages, addBundles, setLocale]);

  return (
    <LocaleContext.Provider value={{ locale, setLocale }}>
      <I18nextProvider i18n={i18n}>{children}</I18nextProvider>
    </LocaleContext.Provider>
  );
}

export function useAppLocale() {
  return useContext(LocaleContext).locale;
}

export function useSetAppLocale() {
  return useContext(LocaleContext).setLocale;
}
