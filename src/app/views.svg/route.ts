import type { NextRequest } from 'next/server';
import { COUNTERS_TABLE_ID, DATABASE_ID } from '@/lib/appwrite/client';

// The view count in my GitHub profile README.

export const dynamic = 'force-dynamic';

const ROW = `/tablesdb/${DATABASE_ID}/tables/${COUNTERS_TABLE_ID}/rows/github-profile`;

async function views(counted: boolean): Promise<number | null> {
  const endpoint = process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT;
  const project = process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID;
  const key = process.env.APPWRITE_CONTACT_API_KEY;
  if (!endpoint || !project) return null;

  const add = counted && key;
  const response = await fetch(endpoint + ROW + (add ? '/count/increment' : ''), {
    method: add ? 'PATCH' : 'GET',
    signal: AbortSignal.timeout(3000), // GitHub's proxy gives up after a few seconds
    headers: { 'Content-Type': 'application/json', 'X-Appwrite-Project': project, ...(add ? { 'X-Appwrite-Key': key } : {}) },
    ...(add ? { body: JSON.stringify({ value: 1 }) } : {}),
    cache: 'no-store',
  });
  if (!response.ok) return null;
  const row = (await response.json()) as { count?: number };
  return row.count ?? null;
}

const wide = (s: string) => [...s].reduce((n, c) => n + (c === ',' ? 4 : /\d/.test(c) ? 7 : 6.4), 0);

// The look of shields.io's flat-square badges, to stand in a row with them.
function badge(label: string, value: string): string {
  const a = Math.round(wide(label)) + 10;
  const b = Math.round(wide(value)) + 10;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${a + b}" height="20" role="img" aria-label="${label}: ${value}"><title>${label}: ${value}</title><path fill="#555" d="M0 0h${a}v20H0z"/><path fill="#24292f" d="M${a} 0h${b}v20H${a}z"/><g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11"><text x="${a / 2}" y="14" textLength="${a - 10}">${label}</text><text x="${a + b / 2}" y="14" textLength="${b - 10}">${value}</text></g></svg>`;
}

function answer(count: number | null): Response {
  return new Response(badge('views', count?.toLocaleString('en-US') ?? '-'), {
    headers: { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'no-cache, no-store, must-revalidate, max-age=0', Expires: '0' },
  });
}

export async function GET(request: NextRequest) {
  // GitHub fetches the picture for the reader, so only its fetches count. It never tells who is reading.
  const counted = /^github-camo\b/i.test(request.headers.get('user-agent') ?? '');
  return answer(await views(counted).catch(() => null));
}

// Without this, Next would answer HEAD through GET and count it.
export async function HEAD() {
  return answer(null);
}
