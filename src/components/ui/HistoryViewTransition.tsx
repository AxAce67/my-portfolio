'use client';

import { useEffect } from 'react';
import { canUseSharedElementTransitions } from '@/lib/viewTransitions';
import { startScrollMemory } from '@/lib/scrollMemory';

// Next.js re-renders on popstate before a view transition can snapshot the old page, so hold the event and replay it inside the transition.

const SHARED_SELECTOR = '[style*="view-transition-name: proj-"]';
const WAIT_TIMEOUT_MS = 1500;

type TransitionCapableDocument = Document & {
  startViewTransition?: (update: () => void | Promise<void>) => unknown;
};

function waitUntilDetached(elements: Element[]): Promise<void> {
  return new Promise((resolve) => {
    const startedAt = Date.now();
    const check = () => {
      if (elements.every((element) => !element.isConnected) || Date.now() - startedAt > WAIT_TIMEOUT_MS) {
        // One more task so layout effects (scroll restoration) have run.
        window.setTimeout(resolve, 0);
        return;
      }
      window.setTimeout(check, 16);
    };
    check();
  });
}

export function HistoryViewTransition() {
  useEffect(() => {
    // registered first so it sees popstate before the listener below holds it back
    startScrollMemory();
    if (!canUseSharedElementTransitions()) return;

    let replaying = false;
    const onPopState = (event: PopStateEvent) => {
      if (replaying) return;
      const shared = Array.from(document.querySelectorAll(SHARED_SELECTOR));
      if (shared.length === 0) return;

      event.stopImmediatePropagation();

      // the old page was just scrolled to the destination's position; put it back before the snapshot
      const scrollYAtPop = window.scrollY;
      window.requestAnimationFrame(() => {
        if (Math.abs(window.scrollY - scrollYAtPop) > 1) window.scrollTo(0, scrollYAtPop);
      });

      (document as TransitionCapableDocument).startViewTransition?.(() => {
        replaying = true;
        window.dispatchEvent(new PopStateEvent('popstate', { state: event.state }));
        replaying = false;
        return waitUntilDetached(shared);
      });
    };

    window.addEventListener('popstate', onPopState, { capture: true });
    return () => window.removeEventListener('popstate', onPopState, { capture: true });
  }, []);

  return null;
}
