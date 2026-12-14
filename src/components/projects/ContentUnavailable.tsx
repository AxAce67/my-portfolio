'use client';

import { useTranslations } from '@/hooks/useTranslations';

export default function ContentUnavailable({ id }: { id?: string }) {
  const t = useTranslations('ProjectDetail');
  return (
    <section id={id} role="status" className="mx-auto max-w-6xl px-4 py-24 text-center">
      <p className="text-sm text-muted-foreground">{t('unavailableDescription')}</p>
      <button type="button" className="btn-outline mt-4 px-4 py-2" onClick={() => window.location.reload()}>
        {t('reload')}
      </button>
    </section>
  );
}
