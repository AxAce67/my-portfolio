import { ASSETS_BUCKET_ID } from '@/lib/appwrite/client';

/**
 * Pictures on public pages are served from this site (/media/<file id>), because the storage host
 * tells search engines to stay out. Only for published content: the editor and its previews keep
 * the storage address, where the signed-in admin can also see private files.
 */

/** Widths the pages offer; the route makes no other size. */
export const IMAGE_WIDTHS = [480, 800, 1200, 1600];

export const FILE_ID = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/;

export function publicImageUrl(url: string): string {
  const endpoint = process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT?.replace(/\/+$/, '');
  const prefix = `${endpoint}/storage/buckets/${ASSETS_BUCKET_ID}/files/`;
  if (!endpoint || !url.startsWith(prefix)) return url;
  const [id, action] = url.slice(prefix.length).split(/[/?]/);
  return FILE_ID.test(id) && (action === 'view' || action === 'preview') ? `/media/${id}` : url;
}

export function publicMarkdownImages(markdown: string | null): string | null {
  return markdown?.replace(/(!\[[^\]]*\]\()([^)\s]+)/g, (_, start: string, url: string) => start + publicImageUrl(url)) ?? null;
}

/** The editor's blocks, with the address of every image block replaced, nested ones too. */
export function publicBlockImages(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(publicBlockImages);
  if (!value || typeof value !== 'object') return value;
  const block = Object.fromEntries(Object.entries(value).map(([key, child]) => [key, publicBlockImages(child)]));
  const props = block.props as { url?: unknown } | undefined;
  if (block.type === 'image' && typeof props?.url === 'string') block.props = { ...props, url: publicImageUrl(props.url) };
  return block;
}
