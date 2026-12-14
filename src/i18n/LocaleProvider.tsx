'use client';

import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { I18nextProvider } from 'react-i18next';
import { createLocaleI18n } from '@/i18n/config';
import { defaultLocale, type AppLocale } from '@/i18n/locales';

const LocaleContext = createContext<AppLocale>(defaultLocale);

type Props = {
  children: ReactNode;
  initialLocale: AppLocale;
  messages: Record<string, unknown>;
};

export function LocaleProvider({ children, initialLocale, messages }: Props) {
  // The locale route supplies its own messages on navigation.
  const i18n = useMemo(() => createLocaleI18n(initialLocale, messages), [initialLocale, messages]);
  useEffect(() => {
    document.documentElement.lang = initialLocale;
  }, [initialLocale]);

  return (
    <LocaleContext.Provider value={initialLocale}>
      <I18nextProvider i18n={i18n}>{children}</I18nextProvider>
    </LocaleContext.Provider>
  );
}

export function useAppLocale() {
  return useContext(LocaleContext);
}
