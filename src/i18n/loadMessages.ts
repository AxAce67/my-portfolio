import type { AppLocale } from '@/i18n/locales';
import { mergeMessages } from '@/i18n/mergeMessages';

// Client side: strings for a language picked from the language menu. Each
// file becomes its own chunk, fetched only when someone switches to it; the
// language a page opens in arrives with the page (app/[locale]/layout.tsx).
const loaders: Record<AppLocale, () => Promise<{ default: Record<string, unknown> }>> = {
  en: () => import('../../messages/en.json'),
  ja: () => import('../../messages/ja.json'),
  'zh-cn': () => import('../../messages/zh-cn.json'),
  'zh-tw': () => import('../../messages/zh-tw.json'),
  ko: () => import('../../messages/ko.json'),
  es: () => import('../../messages/es.json'),
  fr: () => import('../../messages/fr.json'),
  pt: () => import('../../messages/pt.json'),
};

export async function loadClientMessages(locale: AppLocale): Promise<Record<string, unknown>> {
  if (locale === 'en') return (await loaders.en()).default;
  const [own, en] = await Promise.all([loaders[locale](), loaders.en()]);
  return mergeMessages(en.default, own.default);
}
