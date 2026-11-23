import { createInstance, type Resource } from 'i18next';
import { initReactI18next } from 'react-i18next';
import type { AppLocale } from '@/i18n/locales';


type MessageBundle = Resource[string];

// i18next's internal lookup hierarchy (i18n.languages) normalizes region
// subtags to BCP-47 casing (zh-cn -> zh-CN) even with cleanCode set, so the
// resource store needs both the lowercase form (matches our AppLocale/URL
// segments) and the normalized form (what lookups actually resolve to).
export function localeResourceKeys(locale: AppLocale): string[] {
  const normalized = locale.replace(/-([a-z]+)$/, (_, r: string) => `-${r.toUpperCase()}`);
  return normalized === locale ? [locale] : [locale, normalized];
}

const i18nOptions = {
  // English is already merged into each bundle (see i18n/messages.ts)
  fallbackLng: false,
  // Keep i18n.language lowercase (zh-cn, zh-tw) so it matches our
  // AppLocale/URL segments — the resource store above covers both casings
  // since i18next's internal lookup hierarchy still normalizes region
  // subtags regardless of this setting.
  cleanCode: true,
  // Strings for a newly chosen language arrive from the server a moment after
  // the switch (LocaleProvider adds them); re-render when they are added.
  react: { bindI18nStore: 'added' },
  interpolation: {
    escapeValue: false,
    // messages/*.json use next-intl-style single-brace placeholders
    // ({title}) — i18next defaults to {{title}}, so override to match.
    prefix: '{',
    suffix: '}',
  },
} as const;

export function createLocaleI18n(locale: AppLocale, messages: Record<string, unknown>) {
  const resources: Resource = {};
  for (const key of localeResourceKeys(locale)) resources[key] = messages as unknown as MessageBundle;
  const instance = createInstance();
  instance.use(initReactI18next).init({
    ...i18nOptions,
    resources,
    lng: locale,
    initAsync: false,
  });
  return instance;
}
