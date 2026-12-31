// Preload only in CI's Node processes. No Appwrite accounts or production data needed.
const originalFetch = globalThis.fetch;
let views = 1233;
const project = {
  $id: 'example', title: 'Example project', description: 'Sample description',
  $createdAt: '2026-01-01T00:00:00Z', $updatedAt: '2026-01-02T00:00:00Z',
  content_md: 'Sample article', tags: ['example'], is_published: true, kind: 'project',
};
const translated = {
  ...project, $id: 'translated', title: '元の題名', description: '元の説明', content_md: '元の本文',
  translations: JSON.stringify({
    en: { title: 'English title', description: 'English description' },
    ko: { title: '한국어 제목', description: '' },
  }),
  content_md_en: 'English body',
};
const file = (id) => `https://appwrite.aki.sh/v1/storage/buckets/portfolio-assets/files/${id}/view?project=fixture`;
const illustrated = {
  ...project, $id: 'illustrated', title: 'Illustrated', thumbnail_url: file('cover'),
  content_md: `![Diagram](${file('diagram')})\n\n[Original](${file('diagram')})`,
};
const feedItem = (slug, title, date) => `<item><title>${title}</title><description>Excerpt</description><link>https://zenn.dev/aki2957/articles/${slug}</link><pubDate>Thu, ${date} GMT</pubDate></item>`;
globalThis.fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : input);
  if (url.origin === 'https://zenn.dev') {
    return url.pathname.endsWith('/feed')
      ? new Response(`<?xml version="1.0"?><rss><channel>${feedItem('old', 'Older &amp; plain', '01 Jan 2026 00:00:00')}${
        feedItem('new', '<![CDATA[Newer <b> post]]>', '31 Jan 2026 20:00:00')}</channel></rss>`)
      : Response.json({ articles: [
        { slug: 'new', emoji: '🧪', liked_count: 5, user: { username: 'aki2957' } },
        { slug: 'old', emoji: '🚫', liked_count: 9, user: { username: 'someone-else' } },
      ] });
  }
  if (url.origin !== 'https://appwrite.aki.sh') return originalFetch(input, init);
  if (url.pathname.endsWith('/counters/rows/github-profile/count/increment')) return Response.json({ count: ++views });
  if (url.pathname.endsWith('/counters/rows/github-profile')) return Response.json({ count: views });
  if ((init?.method ?? input.method ?? 'GET') !== 'GET') throw new Error('Unexpected Appwrite mutation');
  const path = url.pathname;
  const picture = path.match(/\/files\/([^/]+)\/(view|preview)$/);
  if (picture) {
    // Storage decides by the caller's rights, so the site must not add any of its own.
    const headers = new Headers(init?.headers);
    if (headers.has('x-appwrite-key') || headers.has('cookie')) throw new Error('Pictures are asked for as a visitor');
    if (picture[1] === 'script') return new Response('<svg/>', { headers: { 'content-type': 'image/svg+xml' } });
    if (!['cover', 'diagram'].includes(picture[1])) return Response.json({ message: 'Not found' }, { status: 404 });
    return new Response(picture[2] + (url.searchParams.get('width') ?? ''), { headers: { 'content-type': picture[2] === 'view' ? 'image/png' : 'image/webp' } });
  }
  if (path.endsWith('/projects/rows/illustrated')) return Response.json(illustrated);
  if (path.endsWith('/projects/rows/contact')) return Response.json({
    ...project, $id: 'contact', content_json: JSON.stringify([{
      id: 'contact', type: 'paragraph', props: {}, children: [],
      content: [{ type: 'text', text: 'Contact: team@example.org', styles: {} }],
    }]),
  });
  if (path.endsWith('/projects/rows/example')) return Response.json(project);
  if (path.endsWith('/projects/rows/translated')) return Response.json(translated);
  if (path.endsWith('/site_settings/rows/main')) return Response.json({ avatar_url: null });
  if (path.endsWith('/rows')) {
    const rows = path.endsWith('/projects/rows') ? [project, translated, illustrated] : [];
    return Response.json({ total: rows.length, rows });
  }
  return Response.json({ message: 'Unknown fixture' }, { status: 404 });
};
