import { NextResponse, type NextRequest } from 'next/server';
import { defaultLocale, isAppLocale, type AppLocale } from '@/i18n/locales';

const COOKIE = 'locale';

// Accept-Language tag -> our locale (zh-Hant / zh-TW / zh-HK read as Traditional Chinese)
function fromTag(tag: string): AppLocale | null {
  const t = tag.trim().toLowerCase();
  if (!t) return null;
  if (t.startsWith('zh')) return /hant|tw|hk|mo/.test(t) ? 'zh-tw' : 'zh-cn';
  const base = t.split('-')[0];
  return isAppLocale(base) ? base : null;
}

function pickLocale(req: NextRequest): AppLocale {
  const saved = req.cookies.get(COOKIE)?.value;
  if (saved && isAppLocale(saved)) return saved;
  const header = req.headers.get('accept-language');
  if (!header) return defaultLocale;
  const tags = header
    .split(',')
    .map((part) => {
      const [tag, q] = part.split(';q=');
      return { tag, q: q === undefined ? 1 : Number(q) || 0 };
    })
    .sort((a, b) => b.q - a.q);
  for (const { tag, q } of tags) {
    if (q <= 0) continue;
    const locale = fromTag(tag);
    if (locale) return locale;
  }
  // a browser that names only languages we don't have gets English
  return 'en';
}

export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const first = pathname.split('/')[1] ?? '';

  // on a language path, remember it so the next bare URL opens in the same language
  if (isAppLocale(first)) {
    const headers = new Headers(req.headers);
    headers.set('x-site-locale', first);
    const res = NextResponse.next({ request: { headers } });
    if (req.cookies.get(COOKIE)?.value !== first) {
      res.cookies.set(COOKIE, first, { path: '/', maxAge: 60 * 60 * 24 * 365, sameSite: 'lax' });
    }
    return res;
  }

  // aki.sh, aki.sh/servers, aki.sh/admin ... -> /<language>/...
  const locale = pickLocale(req);
  const rest = pathname === '/' ? '' : pathname === '/admin' ? '/admin/projects' : pathname;
  const url = req.nextUrl.clone();
  url.pathname = `/${locale}${rest}`;
  url.search = search;
  return NextResponse.redirect(url, 307);
}

export const config = {
  // pages only: not api, article pictures, Next's own files, or anything with a dot (favicon.svg, robots.txt, .well-known)
  matcher: ['/((?!api|media/|_next|.*\\..*).*)'],
};

