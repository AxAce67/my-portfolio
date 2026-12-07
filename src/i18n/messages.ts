import type { AppLocale } from '@/i18n/locales';
import { mergeMessages } from '@/i18n/mergeMessages';

import en from '../../messages/en.json';
import ja from '../../messages/ja.json';
import zhCn from '../../messages/zh-cn.json';
import zhTw from '../../messages/zh-tw.json';
import ko from '../../messages/ko.json';
import es from '../../messages/es.json';
import fr from '../../messages/fr.json';
import pt from '../../messages/pt.json';

// for server code (metadata) outside react-i18next; every locale has ja.json's keys
export type Messages = typeof ja;

const messages: Record<AppLocale, Messages> = { en, ja, 'zh-cn': zhCn, 'zh-tw': zhTw, ko, es, fr, pt };

export function getMessages(locale: AppLocale): Messages {
  return messages[locale] ?? messages.en;
}

// only the current language is sent to the client, not all eight
export function getClientMessages(locale: AppLocale): Record<string, unknown> {
  return locale === 'en' ? messages.en : mergeMessages(messages.en, messages[locale]);
}
