'use client';

type TransitionCapableDocument = Document & {
  startViewTransition?: (update: () => void | Promise<void>) => {
    finished: Promise<void>;
  };
};

type RouteTransitionDirection = 'forward' | 'backward';
type RouteTransitionVariant = 'default' | 'document';

type ClickLikeEvent = {
  button: number;
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
  defaultPrevented: boolean;
};

const ROUTE_TRANSITION_CLASS = 'route-transition-active';
const ROUTE_TRANSITION_DOCUMENT_CLASS = 'route-transition-document';
const ROUTE_ENTER_FALLBACK_CLASS = 'route-enter-fallback';

declare global {
  interface Window {
    // lets the destination page wait for the enter animation instead of competing with it for frames
    __routeTransitionFinished?: Promise<void>;
  }
}

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function prefersCompactMotion() {
  return window.matchMedia('(pointer: coarse), (any-pointer: coarse)').matches;
}

export function shouldUseMobileRouteTransitions() {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return false;
  }

  const transitionDocument = document as TransitionCapableDocument;
  return !prefersReducedMotion() && prefersCompactMotion() && !transitionDocument.startViewTransition;
}

export function canUseSharedElementTransitions() {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return false;
  }

  const transitionDocument = document as TransitionCapableDocument;
  return !prefersReducedMotion() && Boolean(transitionDocument.startViewTransition);
}

export function isPlainLeftClick(event: ClickLikeEvent) {
  return !event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

// App Router commits asynchronously, so wait for the URL change and one more task before the "after" snapshot; the timeout keeps slow or same-URL navigations from freezing the screen
const NAVIGATION_WAIT_TIMEOUT_MS = 1500;

function waitForNavigation(previousUrl: string): Promise<void> {
  return new Promise((resolve) => {
    const startedAt = Date.now();
    const check = () => {
      if (window.location.href !== previousUrl || Date.now() - startedAt > NAVIGATION_WAIT_TIMEOUT_MS) {
        window.setTimeout(resolve, 0);
        return;
      }
      // not requestAnimationFrame: rendering is paused while a view transition waits for its callback
      window.setTimeout(check, 16);
    };
    check();
  });
}

function navigateAndWait(action: () => void): Promise<void> {
  const previousUrl = window.location.href;
  action();
  return waitForNavigation(previousUrl);
}

export function runViewTransition(action: () => void) {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    action();
    return;
  }

  const reduceMotion = prefersReducedMotion();
  const transitionDocument = document as TransitionCapableDocument;

  if (reduceMotion || !transitionDocument.startViewTransition) {
    action();
    return;
  }

  transitionDocument.startViewTransition(() => navigateAndWait(action));
}

export function runRouteTransition(
  action: () => void,
  options?: { direction?: RouteTransitionDirection; variant?: RouteTransitionVariant },
) {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    action();
    return;
  }

  const reduceMotion = prefersReducedMotion();
  const transitionDocument = document as TransitionCapableDocument;
  const root = document.documentElement;
  const cleanup = () => {
    root.classList.remove(ROUTE_TRANSITION_CLASS);
    root.classList.remove(ROUTE_TRANSITION_DOCUMENT_CLASS);
  };

  if (reduceMotion) {
    window.__routeTransitionFinished = Promise.resolve();
    action();
    cleanup();
    return;
  }

  void options;

  const scheduleCleanup = () => {
    window.setTimeout(cleanup, 180);
  };

  root.classList.add(ROUTE_TRANSITION_CLASS);
  root.classList.toggle(ROUTE_TRANSITION_DOCUMENT_CLASS, options?.variant === 'document');

  if (!transitionDocument.startViewTransition) {
    // no view transitions (iOS 17 and older): swap, then fade in with .route-enter-fallback
    root.classList.remove(ROUTE_TRANSITION_CLASS, ROUTE_TRANSITION_DOCUMENT_CLASS);
    window.__routeTransitionFinished = navigateAndWait(action).then(
      () =>
        new Promise<void>((resolve) => {
          root.classList.add(ROUTE_ENTER_FALLBACK_CLASS);
          window.setTimeout(() => {
            root.classList.remove(ROUTE_ENTER_FALLBACK_CLASS);
            resolve();
          }, 320);
        }),
    );
    return;
  }

  const transition = transitionDocument.startViewTransition(() => navigateAndWait(action));

  window.__routeTransitionFinished = transition.finished.catch(() => undefined);
  transition.finished.finally(scheduleCleanup);
}
