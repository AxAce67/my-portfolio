// Preload only in CI's Node processes. No Appwrite accounts or production data needed.
const originalFetch = globalThis.fetch;
const project = {
  $id: 'example', title: 'Example project', description: 'Sample description',
  $createdAt: '2026-01-01T00:00:00Z', $updatedAt: '2026-01-02T00:00:00Z',
  content_md: 'Sample article', tags: ['example'], is_published: true, kind: 'project',
};
globalThis.fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : input);
  if (url.origin !== 'https://appwrite.aki.sh') return originalFetch(input, init);
  if ((init?.method ?? input.method ?? 'GET') !== 'GET') throw new Error('Unexpected Appwrite mutation');
  const path = url.pathname;
  if (path.endsWith('/projects/rows/example')) return Response.json(project);
  if (path.endsWith('/site_settings/rows/main')) return Response.json({ avatar_url: null });
  if (path.endsWith('/rows')) {
    const rows = path.endsWith('/projects/rows') ? [project] : [];
    return Response.json({ total: rows.length, rows });
  }
  return Response.json({ message: 'Unknown fixture' }, { status: 404 });
};
