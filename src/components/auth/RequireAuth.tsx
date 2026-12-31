'use client';

import { useEffect, type ReactNode } from 'react';
import { useLocale } from '@/hooks/useLocale';
import { useRouter } from '@/i18n/routing';
import { useSession } from '@/lib/auth/useSession';

type Props = {
  children: ReactNode;
};

export default function RequireAuth({ children }: Props) {
  const { isAdmin, loading } = useSession();
  const locale = useLocale();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !isAdmin) {
      router.replace(`/${locale}/admin/projects`);
    }
  }, [loading, locale, router, isAdmin]);

  if (loading || !isAdmin) return <div aria-busy="true" className="min-h-[36rem]" />;

  return <>{children}</>;
}
