import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { getValidLocale } from '@/i18n/locales';
import { cookies, headers } from 'next/headers';
import { DEFAULT_OG_IMAGE_PATH, getSiteUrl } from '@/lib/seo';
import { geistMono, geistSans } from './fonts';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: "Aki's Portfolio",
  description: 'Portfolio of indie developer Aki featuring web projects and development work.',
  applicationName: "Aki's Portfolio",
  authors: [{ name: 'Aki' }],
  creator: 'Aki',
  publisher: 'Aki',
  icons: {
    icon: '/favicon.svg',
    shortcut: '/favicon.svg',
    apple: '/favicon.svg',
  },
  openGraph: {
    title: "Aki's Portfolio",
    description: 'Portfolio of indie developer Aki featuring web projects and development work.',
    siteName: "Aki's Portfolio",
    images: [
      {
        url: DEFAULT_OG_IMAGE_PATH,
        width: 1200,
        height: 630,
        alt: "Aki's Portfolio",
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: "Aki's Portfolio",
    description: 'Portfolio of indie developer Aki featuring web projects and development work.',
    images: [DEFAULT_OG_IMAGE_PATH],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

function getThemeInitScript() {
  return `
(() => {
  try {
    const root = document.documentElement;
    const stored = localStorage.getItem('theme');
    const serverTheme = root.classList.contains('light') ? 'light' : root.classList.contains('dark') ? 'dark' : null;
    const theme = stored === 'light' || stored === 'dark' ? stored : serverTheme || 'dark';
    root.classList.remove('light', 'dark');
    root.classList.add(theme);
    root.dataset.theme = theme;
    document.cookie = 'theme=' + theme + '; Path=/; Max-Age=31536000; SameSite=Lax';
  } catch {
    document.documentElement.classList.add('dark');
  }
})();
`;
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [cookieStore, requestHeaders] = await Promise.all([cookies(), headers()]);
  const locale = getValidLocale(requestHeaders.get('x-site-locale') ?? '');
  const cookieTheme = cookieStore.get('theme')?.value;
  const initialTheme = cookieTheme === 'light' || cookieTheme === 'dark' ? cookieTheme : undefined;

  return (
    <html lang={locale} className={[initialTheme, geistSans.variable, geistMono.variable].filter(Boolean).join(' ')} data-theme={initialTheme} suppressHydrationWarning>
      <body suppressHydrationWarning>
        <Script id="theme-init" strategy="beforeInteractive" dangerouslySetInnerHTML={{ __html: getThemeInitScript() }} />
        <Script
          src="https://analytics.aki.sh/script.js"
          data-website-id="097815ef-8712-4f7f-b586-14aee526039e"
          data-domains="aki.sh"
          strategy="afterInteractive"
        />
        {children}
      </body>
    </html>
  );
}
