import type { ErrorEvent } from '@sentry/nextjs';

// Errors go to the self-hosted GlitchTip (errors.aki.sh, Sentry-compatible).
// The DSN is public by design: browsers send errors with it.
export const ERROR_TRACKING_DSN = 'https://c7b02c5c499a4f04afdbad2eea747818@errors.aki.sh/2';

function stripQuery(url: string | undefined): string | undefined {
  return url?.split(/[?#]/)[0];
}

// Keep the error and its stack; drop anything that could carry visitor data
// (contact-form text in the admin inbox, query strings, cookies, IPs).
function scrub(event: ErrorEvent): ErrorEvent {
  delete event.user;
  delete event.breadcrumbs;
  delete event.extra;
  if (event.request) {
    event.request = { url: stripQuery(event.request.url), method: event.request.method };
  }
  return event;
}

export const errorTrackingOptions = {
  dsn: ERROR_TRACKING_DSN,
  dataCollection: { userInfo: false, cookies: false, httpHeaders: false, httpBodies: [], urlQueryParams: false },
  maxBreadcrumbs: 0,
  tracesSampleRate: 0,
  beforeSend: scrub,
  enabled: process.env.NODE_ENV === 'production',
};
