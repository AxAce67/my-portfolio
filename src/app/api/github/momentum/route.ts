import { NextResponse } from 'next/server';
import { getGithubMomentum } from '@/lib/server/github/momentum';
import { cacheWithTtl } from '@/lib/server/ttlCache';

const REVALIDATE_SECONDS = 900;

const getCachedMomentum = cacheWithTtl(getGithubMomentum, {
  ttlMs: REVALIDATE_SECONDS * 1000,
  failureTtlMs: 60_000,
  isFailure: (result) => !result.ok,
});

export async function GET() {
  const startedAt = Date.now();
  const result = await getCachedMomentum();
  // A hit on the server cache must not restart the browser's full cache lifetime.
  const age = Math.max(0, Math.ceil((Date.now() - Date.parse(result.data.updatedAt)) / 1000));
  const maxAge = Math.max(0, REVALIDATE_SECONDS - age);
  const headers = {
    'Server-Timing': `github-momentum;dur=${Date.now() - startedAt}`,
    'Cache-Control': result.ok
      ? `public, max-age=${maxAge}, stale-while-revalidate=60`
      : 'no-store',
  };

  return NextResponse.json(result.data, {
    status: result.ok ? 200 : 502,
    headers,
  });
}
