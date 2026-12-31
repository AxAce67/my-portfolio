'use client';

import { type ReactNode } from 'react';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { AppToaster } from '@/components/ui/AppToaster';
import { ScrollToTop } from '@/components/ui/ScrollToTop';
import { HistoryViewTransition } from '@/components/ui/HistoryViewTransition';
import { ThemeProvider } from '@/components/providers/ThemeProvider';
import { getLocaleMeta, type AppLocale } from '@/i18n/routing';
import { LocaleProvider, useAppLocale } from '@/i18n/LocaleProvider';

type Props = {
  children: ReactNode;
  locale: AppLocale;
  initialYear: number;
  messages: Record<string, unknown>;
};

export default function ClientShell({ children, locale, messages, initialYear }: Props) {
  return (
    <LocaleProvider initialLocale={locale} messages={messages}>
      <ClientShellContent initialYear={initialYear}>{children}</ClientShellContent>
    </LocaleProvider>
  );
}

function ClientShellContent({ children, initialYear }: Pick<Props, 'children' | 'initialYear'>) {
  const locale = useAppLocale();
  return (
    <ThemeProvider>
      <ScrollToTop />
      <HistoryViewTransition />
      <div className="flex min-h-screen flex-col">
        <a href="#main-content" className="skip-link">
          {getLocaleMeta(locale).skipToContentLabel}
        </a>
        <Header />
        <main id="main-content" tabIndex={-1} className="flex-1 relative z-10 w-full bg-(--background)">
          {children}
        </main>
        <Footer initialYear={initialYear} />
      </div>
      <AppToaster />
    </ThemeProvider>
  );
}
