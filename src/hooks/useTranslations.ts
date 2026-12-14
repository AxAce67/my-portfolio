import { useMemo } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';

type Translator = UseTranslationResponse<string, undefined>['t'];

// react-i18next namespaces don't walk dotted paths like useTranslations('Dashboard.active'), so split and prefix here
export function useTranslations(namespace?: string): Translator {
  const [ns, ...rest] = namespace ? namespace.split('.') : [];
  const prefix = rest.join('.');
  const { t } = useTranslation(ns || undefined);

  // Effects that depend on this translator should only rerun when its inputs change.
  return useMemo(() => {
    if (!prefix) return t;
    return ((key: string, options?: Record<string, unknown>) => t(`${prefix}.${key}`, options)) as Translator;
  }, [prefix, t]);
}
