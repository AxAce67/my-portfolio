import { Permission, Query, Role, type Models } from 'appwrite';
import {
  ASSETS_BUCKET_ID, DATABASE_ID, PROJECTS_TABLE_ID, SITE_SETTINGS_TABLE_ID,
  MUTUAL_LINKS_TABLE_ID, storage,
} from '@/lib/appwrite/client';
import { listRows } from '@/lib/appwrite/listRows';

type Source = { table: string; id: string };
const publicRead = Permission.read(Role.any());

// Includes nested blocks, inline links and Markdown. Ignore lookalike URLs on other hosts.
export function assetIds(value: unknown): Set<string> {
  const ids = new Set<string>();
  const endpoint = process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT?.replace(/\/+$/, '');
  if (!endpoint) return ids;
  const prefix = `${endpoint}/storage/buckets/${ASSETS_BUCKET_ID}/files/`;
  for (const [url] of (JSON.stringify(value) ?? '').matchAll(/https?:\/\/[^\s"'<>\\)\]]+/g)) {
    if (!url.startsWith(prefix)) continue;
    const id = url.slice(prefix.length).split('/')[0];
    if (/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(id)) ids.add(id);
  }
  return ids;
}

export async function referencedImages(exclude?: Source) {
  const sources = [
    [PROJECTS_TABLE_ID, ['is_published', 'thumbnail_url', 'content_json', 'content_md', 'content_json_en', 'content_md_en', 'service_url']],
    [SITE_SETTINGS_TABLE_ID, ['avatar_url']],
    [MUTUAL_LINKS_TABLE_ID, ['banner_url', 'url']],
  ] as const;
  const all = new Set<string>();
  const published = new Set<string>();
  await Promise.all(sources.map(async ([tableId, fields]) => {
    const { rows } = await listRows<Models.Row & { is_published?: boolean }>({
      databaseId: DATABASE_ID, tableId, queries: [Query.select([...fields])],
    });
    for (const row of rows) {
      if (exclude?.table === tableId && row.$id === exclude.id) continue;
      for (const id of assetIds(row)) {
        all.add(id);
        if (tableId !== PROJECTS_TABLE_ID || row.is_published) published.add(id);
      }
    }
  }));
  return { all, published };
}

// Appwrite row and file writes are separate. Resolve shared references before changing
// access, then compensate any completed permission changes if a later write fails.
export async function saveWithImages<T>(
  source: Source, before: unknown, after: unknown, isPublished: boolean, save: () => Promise<T>,
): Promise<T> {
  const next = assetIds(after);
  const affected = new Set([...assetIds(before), ...next]);
  if (!affected.size) return save();
  const { published } = await referencedImages(source);
  const changed = new Map<string, string[]>();
  const update = (fileId: string, permissions: string[]) =>
    storage.updateFile({ bucketId: ASSETS_BUCKET_ID, fileId, permissions });
  try {
    for (const fileId of affected) {
      const visible = published.has(fileId) || (isPublished && next.has(fileId));
      let file;
      try {
        file = await storage.getFile({ bucketId: ASSETS_BUCKET_ID, fileId });
      } catch (error) {
        if (!visible && (error as {code?: number}).code === 404) continue;
        throw error;
      }
      if (file.$permissions.includes(publicRead) === visible) continue;
      await update(fileId, visible ? [publicRead] : []);
      changed.set(fileId, file.$permissions);
    }
    return await save();
  } catch (error) {
    const results = await Promise.allSettled(Array.from(changed, ([id, acl]) => update(id, acl)));
    if (results.some(result => result.status === 'rejected')) {
      console.error('[assets] Could not restore all file permissions after a failed save');
    }
    throw error;
  }
}
