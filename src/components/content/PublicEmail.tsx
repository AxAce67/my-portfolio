'use client';

import { useSyncExternalStore, type ComponentProps } from 'react';

// Cloudflare may replace visible addresses and mailto links before React hydrates.
const subscribe = () => () => {};
function useHydrated() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}

export function PublicAnchor({ href, ...props }: ComponentProps<'a'>) {
  const hydrated = useHydrated();
  return <a href={!hydrated && href && /^mailto:/i.test(href) ? undefined : href} {...props} />;
}

export function PublicEmail({ text }: { text: string }) {
  const hydrated = useHydrated();
  return hydrated ? text : text.replace(/[\w.+%-]+@[\w.-]+\.[a-z]{2,}/gi, '…');
}
