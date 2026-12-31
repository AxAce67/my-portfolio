import { notFound } from 'next/navigation';
import ClientShell from './ClientShell';
import { isAppLocale, locales, type AppLocale } from '@/i18n/locales';
import { getClientMessages } from '@/i18n/messages';

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;
  if (!isAppLocale(locale)) notFound();

  return (
    <ClientShell initialYear={new Date().getUTCFullYear()} locale={locale as AppLocale} messages={getClientMessages(locale as AppLocale)}>
      {children}
    </ClientShell>
  );
}
