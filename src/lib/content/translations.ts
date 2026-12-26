import { locales, type AppLocale } from '@/i18n/locales';

// Articles are written in Japanese. Titles and descriptions can be translated into every
// language, the body into English; the other languages show the English body.
export const ORIGINAL_LOCALE = 'ja' satisfies AppLocale;
export type ContentLocale = 'ja' | 'en';
export type TranslatedLocale = Exclude<AppLocale, 'ja'>;
export type ProjectTranslations = Partial<Record<TranslatedLocale, { title: string; description: string }>>;

export const translatedLocales = locales.filter((locale): locale is TranslatedLocale => locale !== ORIGINAL_LOCALE);

export function parseTranslations(raw: string | null | undefined): ProjectTranslations {
  let value: unknown;
  try {
    value = JSON.parse(raw || '{}');
  } catch {
    return {};
  }
  const out: ProjectTranslations = {};
  if (typeof value !== 'object' || value === null) return out;
  for (const locale of translatedLocales) {
    const entry = (value as Record<string, { title?: unknown; description?: unknown } | undefined>)[locale];
    const title = typeof entry?.title === 'string' ? entry.title : '';
    const description = typeof entry?.description === 'string' ? entry.description : '';
    if (title.trim() || description.trim()) out[locale] = { title, description };
  }
  return out;
}

type TranslatableText = { title: string | null; description: string | null; translations: ProjectTranslations };

/** The title and description for a language: its own, then English, then the original. */
export function localizeText(source: TranslatableText, locale: AppLocale) {
  const pick = (field: 'title' | 'description') => {
    if (locale === ORIGINAL_LOCALE) return source[field];
    return source.translations[locale]?.[field].trim() || source.translations.en?.[field].trim() || source[field];
  };
  return { title: pick('title'), description: pick('description') };
}

type TranslatableBody = {
  content_md: string | null;
  content_json: unknown;
  content_md_en: string | null;
  content_json_en: unknown;
};

function hasEnglishBody(source: Pick<TranslatableBody, 'content_md_en'>) {
  return Boolean(source.content_md_en?.trim());
}

export function localizeBody(source: TranslatableBody, locale: AppLocale) {
  const contentLocale: ContentLocale = locale !== ORIGINAL_LOCALE && hasEnglishBody(source) ? 'en' : 'ja';
  return contentLocale === 'en'
    ? { content_md: source.content_md_en, content_json: source.content_json_en, content_locale: contentLocale }
    : { content_md: source.content_md, content_json: source.content_json, content_locale: contentLocale };
}

/** The languages an article is offered to search engines in: only those its body is written in. */
export function searchLocales(source: Pick<TranslatableBody, 'content_md_en'>): ContentLocale[] {
  return hasEnglishBody(source) ? ['ja', 'en'] : ['ja'];
}
