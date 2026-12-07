import { useEffect, useLayoutEffect, useRef } from 'react';
import { navigationStateKeys, readSessionNumber, readSessionValue, removeSessionValue } from '@/lib/navigationState';

function waitForNextFrame() {
  return new Promise<void>((resolve) => {
    window.requestAnimationFrame(() => resolve());
  });
}

function waitForTimeout(ms: number) {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function scheduleRetries(fn: () => boolean, maxAttempts = 12, intervalMs = 80): void {
  let attempts = 0;
  const attempt = () => {
    if (fn()) return;
    if (++attempts < maxAttempts) window.setTimeout(attempt, intervalMs);
  };
  attempt();
}

async function waitForCardImage(card: HTMLElement | null) {
  if (!card) {
    await waitForNextFrame();
    return;
  }

  const image = card.querySelector('img');
  if (!image) {
    await waitForNextFrame();
    return;
  }

  if (!image.complete) {
    await Promise.race([
      new Promise<void>((resolve) => {
        image.addEventListener('load', () => resolve(), { once: true });
        image.addEventListener('error', () => resolve(), { once: true });
      }),
      waitForTimeout(120),
    ]);
  }

  await waitForNextFrame();
}

let homeMountedInThisDocument = false;

export function useHomeNavigationRestoration(returningProjectId: string | null, dataReady: boolean) {
  const scrollRestoredRef = useRef(false);

  // wait for the data and the route's enter transition, or the smooth scroll fights the animation for frames
  useEffect(() => {
    if (!dataReady) return;
    const navTargetSection = readSessionValue(navigationStateKeys.navTargetSection);
    if (!navTargetSection) return;

    let cancelled = false;
    void (async () => {
      await (window.__routeTransitionFinished ?? Promise.resolve());
      if (cancelled) return;

      removeSessionValue(navigationStateKeys.navTargetSection);
      const target = document.getElementById(navTargetSection);
      if (!target) return;
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    })();

    return () => {
      cancelled = true;
    };
  }, [dataReady]);

  useLayoutEffect(() => {
    const savedScrollY = readSessionNumber(navigationStateKeys.homeScrollY);
    if (savedScrollY === null) return;

    // an explicit "back" to a named section is handled by the retry loop below; scrolling now fires before the page is tall enough
    const referrerHash = readSessionValue(navigationStateKeys.homeReferrerHash);
    if (referrerHash && readSessionValue(navigationStateKeys.returnToProjects) === '1') return;

    let cancelled = false;
    window.scrollTo(0, savedScrollY);
    scrollRestoredRef.current = true;

    void (async () => {
      const card = returningProjectId
        ? document.querySelector<HTMLElement>(`[data-card-id="${returningProjectId}"]`)
        : null;

      if (card) {
        card.scrollIntoView({ block: 'nearest' });
      }

      await waitForCardImage(card);
      if (!cancelled) {
        // browser-back from /servers never sets returnToProjects, so clear these here too
        removeSessionValue(navigationStateKeys.homeScrollY);
        removeSessionValue(navigationStateKeys.homeReferrerHash);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [returningProjectId]);

  useEffect(() => {
    const navigationEntry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    // the navigation entry keeps saying 'reload' for later in-app visits; only the first home mount is the reload
    const isReload = navigationEntry?.type === 'reload' && !homeMountedInThisDocument;
    // set on the next task so React's dev double-run sees the same answer
    window.setTimeout(() => {
      homeMountedInThisDocument = true;
    }, 0);
    const shouldRestoreProjects = readSessionValue(navigationStateKeys.returnToProjects) === '1';

    let hash = window.location.hash?.replace('#', '') || '';
    if (!hash && shouldRestoreProjects) {
      hash = readSessionValue(navigationStateKeys.homeReferrerHash) || '';
    }

    if (shouldRestoreProjects) {
      const savedScrollY = readSessionNumber(navigationStateKeys.homeScrollY);
      if (savedScrollY !== null && !scrollRestoredRef.current) {
        scheduleRetries(() => {
          if (document.documentElement.scrollHeight > savedScrollY + window.innerHeight * 0.8) {
            window.scrollTo(0, savedScrollY);
            return true;
          }
          if (hash) {
            const target = document.getElementById(hash);
            if (target) {
              target.scrollIntoView({ behavior: 'auto', block: 'start' });
            }
          } else {
            window.scrollTo(0, savedScrollY);
          }
          return false;
        });
      } else if (savedScrollY === null && !hash) {
        const projectsSection = document.getElementById('projects');
        projectsSection?.scrollIntoView({ behavior: 'auto', block: 'start' });
      }
      
      window.setTimeout(() => {
        removeSessionValue(navigationStateKeys.homeScrollY);
        removeSessionValue(navigationStateKeys.homeFromProjectId);
        removeSessionValue(navigationStateKeys.returnToProjects);
        removeSessionValue(navigationStateKeys.homeReferrerHash);
      }, 1000);
      return;
    }

    if (isReload && !window.location.hash?.replace('#', '')) {
      const previousRestoration = window.history.scrollRestoration;
      window.history.scrollRestoration = 'manual';

      const forceTop = () => window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      forceTop();
      const rafId = window.requestAnimationFrame(forceTop);
      const timeoutId = window.setTimeout(forceTop, 80);

      const onLoad = () => {
        forceTop();
        window.history.scrollRestoration = previousRestoration;
      };

      window.addEventListener('load', onLoad, { once: true });
      return () => {
        window.cancelAnimationFrame(rafId);
        window.clearTimeout(timeoutId);
        window.removeEventListener('load', onLoad);
        window.history.scrollRestoration = previousRestoration;
      };
    }

    if (!hash) {
      return;
    }

    window.setTimeout(() => {
      scheduleRetries(() => {
        const target = document.getElementById(hash);
        if (!target) return false;
        target.scrollIntoView({ behavior: 'auto', block: 'start' });
        return true;
      });
    }, 0);
  }, []);
}
