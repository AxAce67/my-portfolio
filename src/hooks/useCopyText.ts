import { toast } from 'sonner';
import { useTranslations } from './useTranslations';

export function useCopyText() {
  const t = useTranslations('Contact');
  return async (text: string, message = t('copied', { value: text })) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(message);
    } catch {
      // Permission denied or the API is unavailable. Keep the value selectable for manual copying.
      toast.error(t('copyFailed'), {
        description: text,
        duration: 10000,
        classNames: { description: 'select-text break-all' },
      });
    }
  };
}
