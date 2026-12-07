'use client';

// Remembers each URL's scroll position so back/forward lands where the page was left; ScrollToTop asks here before moving.

const positions = new Map<string, number>();

// undefined: no back/forward. number: where to land. null: back/forward with no saved position.
let pendingRestore: number | null | undefined;
let clearTimer: number | undefined;
let started = false;

export function startScrollMemory() {
  if (started || typeof window === 'undefined') return;
  started = true;

  window.addEventListener(
    'scroll',
    () => {
      // While a back/forward settles, scroll events belong to neither page.
      if (pendingRestore === undefined) positions.set(window.location.href, window.scrollY);
    },
    { passive: true },
  );

  window.addEventListener(
    'popstate',
    () => {
      if (pendingRestore !== undefined) return; // replayed event, already noted
      pendingRestore = positions.get(window.location.href) ?? null;
      // A popstate that changes no route (e.g. a hash) is never consumed.
      window.clearTimeout(clearTimer);
      clearTimer = window.setTimeout(() => {
        pendingRestore = undefined;
      }, 3000);
    },
    { capture: true },
  );
}

// lets parts that mount after the route commit tell the last navigation was a back/forward restore
let lastRestore: { href: string; y: number | null; at: number } | undefined;

export function takeHistoryRestore(): number | null | undefined {
  const value = pendingRestore;
  pendingRestore = undefined;
  window.clearTimeout(clearTimer);
  if (value !== undefined) lastRestore = { href: window.location.href, y: value, at: Date.now() };
  return value;
}

export function recentHistoryRestore(): number | null | undefined {
  if (!lastRestore || lastRestore.href !== window.location.href || Date.now() - lastRestore.at > 2000) return undefined;
  return lastRestore.y;
}

const RESTORE_TIMEOUT_MS = 1500;

// a page still filling in may be too short at first, so retry until it fits, the user scrolls, or time runs out
export function restoreScroll(y: number) {
  window.scrollTo(0, y);
  if (Math.abs(window.scrollY - y) <= 1) return;

  const stop = () => {
    observer.disconnect();
    window.clearTimeout(timer);
    for (const type of ['wheel', 'touchstart', 'keydown'] as const) window.removeEventListener(type, stop);
  };
  const observer = new ResizeObserver(() => {
    window.scrollTo(0, y);
    if (Math.abs(window.scrollY - y) <= 1) stop();
  });
  observer.observe(document.body);
  const timer = window.setTimeout(stop, RESTORE_TIMEOUT_MS);
  for (const type of ['wheel', 'touchstart', 'keydown'] as const) window.addEventListener(type, stop, { passive: true });
}
