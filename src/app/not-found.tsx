import ClientShell from './[locale]/ClientShell';
import { getClientMessages } from '@/i18n/messages';
import NotFoundPage from '@/views/NotFoundPage';

// outside /[locale] there is no LocaleProvider, so give this page the Japanese one
export default function NotFound() {
  return (
    <ClientShell initialYear={new Date().getUTCFullYear()} locale="ja" messages={getClientMessages('ja')}>
      <NotFoundPage />
    </ClientShell>
  );
}
