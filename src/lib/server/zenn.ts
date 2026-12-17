import { connection } from 'next/server';
import { ZENN_PROFILE_URL, type BlogPost } from '@/lib/blog';

const USERNAME = new URL(ZENN_PROFILE_URL).pathname.slice(1);
const FRESH_MS = 30 * 60 * 1000;
const RETRY_MS = 60 * 1000;
const TIMEOUT_MS = 4000;

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

function decode(value: string) {
  const cdata = /^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/.exec(value);
  if (cdata) return cdata[1].trim();
  return value
    .replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (match, hex, dec, name) => {
      if (name) return ENTITIES[name] ?? match;
      const code = Number.parseInt(hex ?? dec, hex ? 16 : 10);
      return code <= 0x10ffff ? String.fromCodePoint(code) : match;
    })
    .trim();
}

function tag(item: string, name: string) {
  const match = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`).exec(item);
  return match ? decode(match[1]) : '';
}

export function parseFeed(xml: string): BlogPost[] {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].flatMap(([, item]) => {
    const url = tag(item, 'link');
    const title = tag(item, 'title');
    const published = new Date(tag(item, 'pubDate'));
    if (!title || !url.startsWith('https://zenn.dev/') || Number.isNaN(published.getTime())) return [];
    return [{
      id: url.split('/').pop() ?? url,
      title,
      excerpt: tag(item, 'description').replace(/\s+/g, ' '),
      url,
      publishedAt: published.toISOString(),
      emoji: null,
      likes: null,
    }];
  });
}

function get(url: string) {
  return fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS), cache: 'no-store' });
}

async function loadFeed() {
  const response = await get(`${ZENN_PROFILE_URL}/feed?all=1`);
  if (!response.ok) throw new Error(`Zenn feed: ${response.status}`);
  const xml = await response.text();
  if (!xml.includes('<rss')) throw new Error('Zenn feed: not RSS');
  return parseFeed(xml);
}

type ZennArticle = { slug?: string; emoji?: string; liked_count?: number; user?: { username?: string } };

// The API is unofficial, so it only adds the emoji and likes. For an unknown user it
// returns everyone's articles, hence the username check.
async function loadExtras() {
  const response = await get(`https://zenn.dev/api/articles?username=${USERNAME}&order=latest`);
  if (!response.ok) throw new Error(`Zenn API: ${response.status}`);
  const { articles } = (await response.json()) as { articles?: ZennArticle[] };
  return new Map((articles ?? []).filter((a) => a.user?.username === USERNAME).map((a) => [a.slug, a]));
}

async function loadPosts(): Promise<BlogPost[]> {
  const [posts, extras] = await Promise.all([loadFeed(), loadExtras().catch(() => null)]);
  return posts
    .map((post) => {
      const extra = extras?.get(post.id);
      return { ...post, emoji: extra?.emoji ?? null, likes: extra?.liked_count ?? null };
    })
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

let posts: BlogPost[] | null = null;
let nextLoadAt = 0;
let inflight: Promise<void> | null = null;

/** Newest first. Null only while Zenn has not answered once since the server started. */
export async function getBlogPosts(): Promise<BlogPost[] | null> {
  await connection(); // read at request time, never during the build
  if (Date.now() >= nextLoadAt && !inflight) {
    inflight = loadPosts()
      .then((loaded) => {
        posts = loaded;
        nextLoadAt = Date.now() + FRESH_MS;
      })
      .catch((error) => {
        console.error('[blog] Could not load Zenn', error);
        nextLoadAt = Date.now() + RETRY_MS;
      })
      .finally(() => {
        inflight = null;
      });
  }
  // With an older list at hand, refresh in the background instead of keeping the page waiting.
  if (!posts && inflight) await inflight;
  return posts;
}
