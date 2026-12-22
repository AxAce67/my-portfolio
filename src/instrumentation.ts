import * as Sentry from '@sentry/nextjs';
import { errorTrackingOptions } from './lib/errorTracking';

export function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs' || process.env.NEXT_RUNTIME === 'edge') {
    Sentry.init({ ...errorTrackingOptions, environment: process.env.SENTRY_ENVIRONMENT ?? 'production' });
  }
}

export const onRequestError = Sentry.captureRequestError;
