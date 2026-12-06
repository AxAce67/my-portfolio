import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { cookies } from 'next/headers';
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
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const theme = stored === 'light' || stored === 'dark' ? stored : serverTheme || (prefersDark ? 'dark' : 'light');
    root.classList.remove('light', 'dark');
    root.classList.add(theme);
    root.dataset.theme = theme;
    document.cookie = 'theme=' + theme + '; Path=/; Max-Age=31536000; SameSite=Lax';
  } catch {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    document.documentElement.classList.add(prefersDark ? 'dark' : 'light');
  }
})();
`;
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const cookieStore = await cookies();
  const cookieTheme = cookieStore.get('theme')?.value;
  const initialTheme = cookieTheme === 'light' || cookieTheme === 'dark' ? cookieTheme : undefined;

  return (
    <html lang="ja" className={[initialTheme, geistSans.variable, geistMono.variable].filter(Boolean).join(' ')} data-theme={initialTheme} suppressHydrationWarning>
      <body suppressHydrationWarning>
        <Script id="theme-init" strategy="beforeInteractive" dangerouslySetInnerHTML={{ __html: getThemeInitScript() }} />
        <Script
          src="https://analytics.aki.sh/script.js"
          data-website-id="37176f59-41f2-4fd6-b3f8-949a03f12d5c"
          data-domains="aki.sh"
          strategy="afterInteractive"
        />
        {children}
      </body>
    </html>
  );
}
