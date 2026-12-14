import { Query, type Models } from 'appwrite';
import { tablesDB } from './client';

type Options = { databaseId: string; tableId: string; queries: string[]; limit?: number };

// The home page needs one small page plus the total. Other lists must not
// silently stop at the first page, especially when checking asset references.
export async function listRows<T extends Models.Row>({ databaseId, tableId, queries, limit }: Options) {
  const rows: T[] = [];
  const pageSize = limit ?? 100;
  const seen = new Set<string>();
  let cursor: string | undefined;
  for (;;) {
    const page = await tablesDB.listRows<T>({
      databaseId,
      tableId,
      queries: [...queries, Query.limit(pageSize), ...(cursor ? [Query.cursorAfter(cursor)] : [])],
    });
    rows.push(...page.rows);
    if (limit || page.rows.length < pageSize) return { rows, total: page.total };
    cursor = page.rows.at(-1)?.$id;
    if (!cursor || seen.has(cursor)) throw new Error(`Pagination stalled on ${tableId}`);
    seen.add(cursor);
  }
}
