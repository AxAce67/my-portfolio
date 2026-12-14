import { type NextRequest } from 'next/server';
import { readJson } from '@/lib/server/readJson';

// One log line per CSP report (read with `docker logs … | grep csp-report`); URLs are cut at their path and nothing is stored.
const MAX_BYTES = 8_192;

function short(value: unknown): string {
  if (typeof value !== 'string') return '';
  try {
    const url = new URL(value);
    return `${url.origin}${url.pathname}`.slice(0, 200);
  } catch {
    return value.slice(0, 100);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await readJson(request, MAX_BYTES) as { 'csp-report'?: Record<string, unknown> };
    const r = body?.['csp-report'];
    if (!r) return new Response(null, { status: 204 });
    console.warn(
      'csp-report',
      JSON.stringify({
        page: short(r['document-uri']),
        directive: String(r['violated-directive'] ?? r['effective-directive'] ?? '').slice(0, 60),
        blocked: short(r['blocked-uri']),
      }),
    );
  } catch {
    // not a CSP report
  }
  return new Response(null, { status: 204 });
}
