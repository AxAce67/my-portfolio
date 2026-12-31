import * as Sentry from '@sentry/browser';
import { errorTrackingOptions } from './lib/errorTracking';

Sentry.init({
  ...errorTrackingOptions,
  environment: typeof window !== 'undefined' && window.location.hostname === 'aki.sh' ? 'production' : 'preview',
});
