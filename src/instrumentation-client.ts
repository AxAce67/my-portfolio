import * as Sentry from '@sentry/nextjs';
import { errorTrackingOptions } from './lib/errorTracking';

Sentry.init({
  ...errorTrackingOptions,
  environment: typeof window !== 'undefined' && window.location.hostname === 'aki.sh' ? 'production' : 'preview',
});
