import type { NextRequest } from 'next/server';
import { ASSETS_BUCKET_ID } from '@/lib/appwrite/client';
import { IMAGE_WIDTHS, AVATAR_WIDTHS } from '@/lib/content/imageWidths';
import { FILE_ID } from '@/lib/content/publicImages';

// Pictures of published articles. Asked for without any key, so storage refuses private files here too.

// No SVG: it can carry scripts, which would then run on this site's address.
const TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif']);

const failed = (status: number) => new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const width = request.nextUrl.searchParams.get('w');
  const endpoint = process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT?.replace(/\/+$/, '');
  const project = process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID;
  if (!endpoint || !project) return failed(503);
  if (!FILE_ID.test(id) || (width !== null && ![...IMAGE_WIDTHS, ...AVATAR_WIDTHS].some((offered) => String(offered) === width))) return failed(404);

  const query = new URLSearchParams({ project, ...(width ? { width, output: 'webp', quality: '78' } : {}) });
  try {
    const file = await fetch(`${endpoint}/storage/buckets/${ASSETS_BUCKET_ID}/files/${id}/${width ? 'preview' : 'view'}?${query}`, {
      cache: 'no-store',
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(20_000)]),
    });
    const type = file.headers.get('content-type')?.split(';')[0].trim() ?? '';
    if (!file.ok || !TYPES.has(type)) {
      await file.body?.cancel();
      return failed(file.status >= 500 ? 502 : 404);
    }
    return new Response(file.body, {
      // A changed picture gets a new id. "private" keeps shared caches from holding one whose article was withdrawn.
      headers: { 'Content-Type': type, 'Cache-Control': 'private, max-age=2592000' },
    });
  } catch {
    return failed(502);
  }
}
