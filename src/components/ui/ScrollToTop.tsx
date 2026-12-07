import { useLayoutEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { navigationStateKeys, readSessionValue } from '@/lib/navigationState';
import { restoreScroll, takeHistoryRestore } from '@/lib/scrollMemory';

// pages that restore their own scroll read one of these in a layout effect and clear it

export function ScrollToTop() {
  const pathname = usePathname() ?? '';
  const hasPendingRestoreRef = useRef(false);

  // captured during render, before any layout effect
  const isHome = pathname === '/' || /^\/[a-z-]+\/?$/.test(pathname);
  const isProjects = /^\/[a-z-]+\/projects\/?$/.test(pathname);

  let shouldSkip = false;
  if (isHome && readSessionValue(navigationStateKeys.homeScrollY) !== null) shouldSkip = true;
  if (isProjects && readSessionValue(navigationStateKeys.projectsScrollY) !== null) shouldSkip = true;
  if (readSessionValue(navigationStateKeys.languageScrollY) !== null) shouldSkip = true;

  hasPendingRestoreRef.current = shouldSkip;

  // runs after the page's own layout effects, so on back/forward it has the last word
  useLayoutEffect(() => {
    const historyRestore = takeHistoryRestore();
    if (historyRestore !== undefined) {
      if (historyRestore !== null) restoreScroll(historyRestore);
      return;
    }
    if (!hasPendingRestoreRef.current) {
      window.scrollTo(0, 0);
    }
  }, [pathname]);

  return null;
}
