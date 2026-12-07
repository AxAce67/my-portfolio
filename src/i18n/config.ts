import { createInstance, type Resource } from 'i18next';
import { initReactI18next } from 'react-i18next';
import type { AppLocale } from '@/i18n/locales';


type MessageBundle = Resource[string];

// i18next normalizes zh-cn to zh-CN in lookups even with cleanCode, so store both casings
export function localeResourceKeys(locale: AppLocale): string[] {
  const normalized = locale.replace(/-([a-z]+)$/, (_, r: string) => `-${r.toUpperCase()}`);
  return normalized === locale ? [locale] : [locale, normalized];
}

const i18nOptions = {
  fallbackLng: false,
  // keep i18n.language lowercase to match AppLocale and URL segments
  cleanCode: true,
  // strings for a newly chosen language arrive a moment after the switch
  react: { bindI18nStore: 'added' },
  interpolation: {
    escapeValue: false,
    // messages use single-brace {title} placeholders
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
