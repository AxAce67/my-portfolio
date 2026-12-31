import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';

// The profile text shows how many servers are listed in src/lib/selfHostedServers.ts.
const serverCount = (readFileSync(new URL('../src/lib/selfHostedServers.ts', import.meta.url), 'utf8').match(/tailscaleHostname:/g) ?? []).length;

const base = 'http://127.0.0.1:3448';
const draftKey = 'portfolio-admin-draft:new';
const messages = (locale) => JSON.parse(readFileSync(`messages/${locale}.json`, 'utf8'));
const locales = ['ja', 'en', 'fr', 'es', 'pt', 'ko', 'zh-cn', 'zh-tw'];
let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser?.close(); });

async function fixture(t, mock = () => null, timezoneId) {
  const page = await browser.newPage({ viewport: { width: 375, height: 812 }, reducedMotion: 'reduce', timezoneId });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, []);
  });
  page.setDefaultTimeout(10000);
  // No writes leave the browser. Only local pages and their static resources pass through.
  await page.route('**/*', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === base && !url.pathname.startsWith('/api/') && req.method() === 'GET') return route.continue();
    if (url.pathname.endsWith('/account') || url.pathname.includes('/tablesdb/') || url.pathname.includes('/storage/')) {
      const headers = {
        'access-control-allow-origin': base,
        'access-control-allow-credentials': 'true',
        'access-control-allow-methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
        'access-control-allow-headers': req.headers()['access-control-request-headers'] || '*',
      };
      if (req.method() === 'OPTIONS') return route.fulfill({ headers, status: 204 });
      const json = url.pathname.endsWith('/account') ? { $id: 'test', labels: ['admin'] } : { total: 0, rows: [] };
      return route.fulfill({ headers, json, ...await mock(req, url) });
    }
    if (url.origin === base && url.pathname === '/api/server-status') return route.fulfill(await mock(req, url));
    return route.abort();
  });
  return page;
}

test('translation keys, placeholders and initial html language', async () => {
  function schema(value) {
    if (typeof value === 'string') return value.match(/\{\w+\}/g)?.sort() ?? [];
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, schema(v)]));
  }
  for (const locale of locales) {
    assert.deepEqual(schema(messages(locale)), schema(messages('ja')));
    const html = await (await fetch(base + '/' + locale)).text();
    assert.ok(html.includes(`<html lang="${locale}"`));
    assert.ok(!html.includes(messages(locale).ProjectDetail.unavailableDescription + '</p>'));
  }
});

test('blog lists Zenn posts newest first and links out', async (t) => {
  const page = await fixture(t);
  for (const [path, section] of [['/en', '#blog'], ['/en/blog', 'main']]) {
    await page.goto(base + path);
    const posts = page.locator(`${section} a[href^="https://zenn.dev/aki2957/articles/"]`);
    assert.equal(await posts.count(), 2);
    const [newer, older] = await posts.allTextContents();
    assert.match(newer, /🧪.*Newer <b> post.*2026\.02\.01.*5.*In Japanese/);
    assert.match(older, /Older & plain/);
    // The unofficial API returned another user's article under the same slug.
    assert.doesNotMatch(older, /🚫/);
  }
});

test('avatar matches JSON-LD, language switch updates metadata and body', async (t) => {
  const page = await fixture(t);
  await page.goto(base + '/ja');
  const person = await page.locator('script[type="application/ld+json"]').first()
    .evaluate(el => JSON.parse(el.textContent).find(entry => entry['@type'] === 'Person'));
  const avatar = await page.locator('img[alt="Aki profile"]').first().getAttribute('src');
  assert.equal(new URL(avatar, person.url).href, person.image);
  await page.locator('.locale-select__trigger:visible').first().click();
  await page.getByText('English', {exact: true}).first().click();
  await page.waitForURL(base + '/en');
  await page.waitForSelector('link[rel="canonical"][href$="/en"]', { state: 'attached' });
  assert.equal(await page.locator('meta[name=description]').getAttribute('content'), messages('en').Seo.homeDescription);
  await page.getByText(messages('en').About.profileParagraph3.replace('{servers}', String(serverCount))).first().waitFor({state:'attached'});
  assert.equal(await page.locator('html').getAttribute('lang'), 'en');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
});

test('new draft defaults to private, immediate edits autosave, restore keeps body and sends only once', async (t) => {
  const writes = [];
  const page = await fixture(t, async (req) => {
    if (req.method() !== 'POST') return;
    writes.push(req.postDataJSON());
    await new Promise(resolve => setTimeout(resolve, 500));
    return { status: 503, json: { message: 'Offline' } };
  });
  await page.goto(base + '/ja/admin/projects/new');
  const title = page.locator('textarea').first();
  await title.fill('Test title');
  assert.equal(await page.getByRole('switch').first().getAttribute('aria-checked'), 'false');
  await page.waitForFunction(key => JSON.parse(localStorage.getItem(key))?.title === 'Test title', draftKey);
  await page.evaluate(key => {
    const draft = JSON.parse(localStorage.getItem(key));
    draft.content_json = [{ type: 'paragraph', content: 'Recovered body', children: [{ type: 'paragraph', content: 'Nested' }] }];
    draft.content_md = 'Recovered body';
    localStorage.setItem(key, JSON.stringify(draft));
  }, draftKey);
  await page.reload();
  await page.getByText('復元する', { exact: true }).click();
  assert.equal(await title.inputValue(), 'Test title');
  await page.locator('.bn-editor').getByText('Recovered body', { exact: true }).click();
  await page.keyboard.type(' more');
  await page.locator('textarea').nth(1).fill('Description');
  await page.keyboard.press('Control+s');
  await page.keyboard.press('Control+s');
  await page.waitForFunction(key => JSON.parse(localStorage.getItem(key)).content_md.includes('more'), draftKey);
  assert.equal(writes.length, 1);
  assert.deepEqual(writes[0].permissions, []);
  assert.equal(writes[0].data.is_published, false);
  const text = JSON.parse(writes[0].data.content_json)[0].content.map(item => item.text).join('');
  assert.ok(text.includes(' more'));
  assert.equal(text.replace(' more', ''), 'Recovered body');
  assert.match(writes[0].data.content_json, /Nested/);
});

test('failed monitoring clears online badges and preserves last observation', async (t) => {
  let failed = false;
  const page = await fixture(t, () => failed ? { status: 503, json: {} } : {
    json: { devices: [{ name: 'home-server', online: true }], metrics: [], observedAt: '2026-10-02T03:12:15Z' },
  });
  await page.goto(base + '/ja/servers');
  const refresh = page.getByRole('button', { name: /更新時刻/ });
  await page.waitForFunction(() => document.body.innerText.includes(':12:15'));
  const last = await refresh.innerText();
  await page.getByRole('button', {name:/Tokyo: Home Server オンライン/}).waitFor();
  failed = true;
  await refresh.click();
  await page.getByRole('button', {name:/Tokyo: Home Server 状態不明/}).waitFor();
  assert.equal(await page.getByText('オンライン', { exact: true }).count(), 1); // map legend only
  assert.equal(await refresh.innerText(), last);
});

test('shared images on page two survive cleanup, unreferenced images are removed', async (t) => {
  const asset = id => `https://appwrite.aki.sh/v1/storage/buckets/portfolio-assets/files/${id}/view`;
  const project = i => ({
    $id: 'row' + i, title: 'Article ' + i, status: 'development', tags: [],
    $updatedAt: '2026-01-01T00:00:00Z', thumbnail_url: i === 101 ? asset('shared') : null,
  });
  const deletes = [];
  const page = await fixture(t, (req,url) => {
    if (req.method() === 'DELETE') {
      deletes.push(url.pathname);
      return {json:{}};
    }
    if (url.pathname.includes('/storage/')) return {json: { $permissions: [] }};
    if (url.pathname.endsWith('/projects/rows/row0')) return { json: {
      ...project(0), thumbnail_url:asset('shared'),
      content_json:JSON.stringify([{children:[{props:{url:asset('unused')}}]}]),
    }};
    if (url.pathname.endsWith('/projects/rows')) {
      const second = decodeURIComponent(url.search).includes('cursorAfter');
      return {json:{total:101, rows:second ? [project(101)] : Array.from({length:100}, (_,i)=> project(i))}};
    }
  });
  await page.goto(base + '/ja/admin/projects');
  await page.getByText('Article 101', {exact:true}).waitFor({state:'attached'});
  await page.getByRole('button', {name:'削除', exact:true}).first().click();
  await page.getByRole('dialog').getByRole('button', {name:'削除',exact:true}).click();
  await page.getByRole('dialog').waitFor({state:'hidden'});
  assert.deepEqual(deletes.map(p => p.split('/').pop()), ['row0','unused']);
});

test('saving before the draft debounce completes leaves no stale draft', async (t) => {
  const key = 'portfolio-admin-draft:sample';
  const page = await fixture(t, (req, url) => {
    if (url.pathname.endsWith('/rows/sample')) return { json: {
      $id:'sample', title:'Original', content_json:'[{"type":"paragraph","content":"Hello"}]',
      $createdAt:'2026-01-01T00:00:00Z', $updatedAt:'2026-01-01T00:00:00Z',
    }};
  });
  await page.goto(base + '/ja/admin/projects/sample');
  await page.locator('textarea').first().fill('Updated');
  const saved = page.waitForResponse(r => r.request().method() === 'PATCH');
  await page.keyboard.press('Control+s');
  const sent = (await saved).request().postDataJSON();
  assert.equal(sent.data.title, 'Updated');
  assert.deepEqual(sent.permissions, []);
  await page.waitForTimeout(950);
  assert.equal(await page.evaluate(key => localStorage.getItem(key), key), null);
});

test('inbox reads six pages once and only marks a reply on explicit confirmation', async (t) => {
  let reads = 0;
  const changes = [];
  const page = await fixture(t, (req,url) => {
    if (req.method() === 'PATCH') {
      changes.push(req.postDataJSON().data.status);
      return {json:{}};
    }
    if (!url.pathname.endsWith('/contact_messages/rows')) return;
    if (++reads > 6) return {status:503,json:{}};
    const start = (reads - 1) * 100;
    return {json: {total:501, rows:Array.from({length:reads === 6 ? 1 : 100}, (_,i) => ({
      $id:String(start+i), $createdAt:'2026-01-01T00:00:00Z', subject:'Mail ' + (start+i),
      name:'Test', email:'fixture@example.invalid', status:'read',
    }))}};
  });
  await page.goto(base + '/ja/admin/inbox');
  await page.getByText('Mail 500',{exact:true}).click();
  const dialog = page.getByRole('dialog');
  const link = dialog.locator('a[href^="mailto:"]');
  await link.evaluate(el => el.addEventListener('click', e => e.preventDefault()));
  await link.click();
  assert.deepEqual(changes, []);
  const updated = page.waitForResponse(r => r.request().method() === 'PATCH');
  await dialog.getByText('返信済みにする').click();
  await updated;
  assert.deepEqual(changes, ['replied']);
  assert.equal(reads, 6);
});

test('leaving before the debounce flushes the most recent edit', async (t) => {
  const page = await fixture(t);
  await page.goto(base + '/ja/admin/projects/new');
  await page.locator('textarea').first().fill('Last keystroke');
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  assert.equal(await page.evaluate(key => JSON.parse(localStorage.getItem(key))?.title, draftKey), 'Last keystroke');
});

test('failed admin reads display recovery UI instead of an empty list', async (t) => {
  const page = await fixture(t, (_, url) => url.pathname.includes('/tablesdb/') ? {status:503,json:{message:'Offline'}} : null);
  for (const tab of ['projects','profile','links','active']) {
    await page.goto(base + '/ja/admin/' + tab);
    await page.getByText(messages('ja').ProjectDetail.unavailableDescription, {exact:true}).waitFor();
  }
});

test('live age ticks on mobile and desktop', async (t) => {
  const page = await fixture(t);
  await page.goto(base + '/ja');
  for (const width of [320, 375, 1280]) {
    await page.setViewportSize({width, height: 820});
    const age = page.locator('#about p:visible').filter({hasText: /年齢\s*\d+\.\d{11}/});
    await age.waitFor();
    const initial = await age.innerText();
    await page.waitForFunction(previous => [...document.querySelectorAll('#about p')].some(p =>
      p.offsetWidth && /年齢\s*\d+\.\d{11}/.test(p.innerText) && p.innerText !== previous
    ), initial);
    assert.ok(await age.evaluate(el => el.scrollWidth <= el.clientWidth));
  }
});

test('mobile navigation, skills, theme and loopback ad exclusion', async (t) => {
  const page = await fixture(t);
  const ads = [];
  page.on('request', request => {
    if (new URL(request.url()).hostname === 'ar-cdn.net') ads.push(request.url());
  });
  await page.goto(base + '/ja');
  await page.getByRole('button', { name: 'Toggle menu' }).click();
  await page.locator('#mobile-site-menu').getByRole('button', {name:/skills/i}).click();
  await page.locator('#mobile-site-menu').waitFor({ state: 'hidden' });
  await page.waitForFunction(() => {
    const top = document.querySelector('#skills').getBoundingClientRect().top;
    return top >= 0 && top < 120;
  });
  const category = page.getByRole('button', { name: messages('ja').Skills.categories.ai, exact: true });
  await category.click();
  assert.equal(await category.getAttribute('aria-pressed'), 'true');
  const theme = await page.locator('html').getAttribute('data-theme');
  await page.locator('[aria-label="Toggle theme"]:visible').first().click();
  await page.waitForFunction(old => document.documentElement.dataset.theme !== old, theme);
  assert.deepEqual(ads, []);
});

test('public archive search opens a matching article and returns to the list', async (t) => {
  const page = await fixture(t);
  await page.goto(base + '/ja/projects');
  const cards = page.locator('main a[href^="/ja/projects/"]');
  await cards.first().waitFor();
  const title = (await cards.first().locator('h2,h3').first().innerText()).trim();
  await page.locator('#projects-q').fill(title);
  assert.equal(await cards.count(), 1);
  const path = await cards.first().getAttribute('href');
  await cards.first().click();
  await page.waitForURL(base + path);
  await page.locator('main h1').filter({hasText:title}).waitFor();
  await page.goBack();
  await page.waitForURL(base + '/ja/projects');
  await cards.first().waitFor();
  await page.waitForFunction(value => document.querySelector('#projects-q')?.value === value, title);
  assert.equal(await cards.count(), 1);
  await page.fill('#projects-q', 'nonexistent-archive-query');
  await page.getByRole('button', {name:messages('ja').ProjectList.clearFilters}).click();
  assert.equal(await page.inputValue('#projects-q'), '');
  await cards.first().waitFor();
});

test('non-admin accounts cannot load editor, inbox or dashboard data', async (t) => {
  const reads = [];
  const page = await fixture(t, (req, url) => {
    if (url.pathname.endsWith('/account')) return { json: { $id: 'member', labels: [] } };
    reads.push(url.pathname);
  });
  for (const path of ['projects/new', 'projects/sample', 'projects/sample/preview', 'inbox']) {
    await page.goto(base + '/ja/admin/' + path);
    await page.getByText(messages('ja').Dashboard.adminRequired, {exact:true}).waitFor();
    assert.equal(await page.locator('textarea').count(), 0);
  }
  assert.deepEqual(reads, []);
});

test('mobile and desktop share a single GitHub refresh and cache its result', async (t) => {
  const page = await fixture(t);
  let requests = 0;
  const payload = {
    ok: true, username: 'example', weeklyCommits: 14, streakDays: 7, source: 'graphql',
    daily: Array.from({ length: 7 }, (_, i) => ({ date: '2026-01-0' + (i + 1), commits: 2 })),
    updatedAt: new Date().toISOString(),
  };
  await page.route('**/api/github/momentum', route => {
    requests++;
    return route.fulfill({ json: payload });
  });
  await page.goto(base + '/ja');
  const label = messages('ja').About.momentum.weeklyCommits;
  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 812 });
    const card = page.getByText(label, { exact: true }).filter({ visible: true }).locator('..');
    await card.getByText('14', { exact: true }).waitFor();
  }
  assert.equal(requests, 1);
  const cached = await page.evaluate(() => JSON.parse(localStorage.getItem('aki:github-momentum:v1')));
  assert.deepEqual(cached.payload, payload);
  await page.reload();
  await page.getByText(label, { exact:true }).locator('..').getByText('14', {exact:true}).waitFor();
  assert.equal(requests, 1);
});

test('GitHub outage does not report zero commits', async (t) => {
  const page = await fixture(t);
  await page.goto(base + '/ja');
  await page.getByText(messages('ja').About.momentum.unavailable).first().waitFor({state:'attached'});
  const card = page.getByText(messages('ja').About.momentum.weeklyCommits).first();
  assert.equal(await card.locator('..').locator('p').first().textContent(), '—');
});

test('project dates agree with the server across midnight in western time zones', async (t) => {
  const page = await fixture(t, undefined, 'America/Los_Angeles');
  await page.goto(base + '/en/projects/example');
  // Wait for hydration by opening the menu before checking the rendered dates.
  await page.locator('.locale-select__trigger:visible').first().click();
  await page.locator('.locale-select__trigger[aria-expanded=true]:visible').first().waitFor();
  const article = await page.locator('main').innerText();
  assert.match(article, /Created Jan 1, 2026/);
  assert.match(article, /Updated Jan 2, 2026/);
});

test('contact preview can be cancelled, then confirmed once with a fresh token', async (t) => {
  const page = await fixture(t);
  const sent = [];
  await page.route('**/api/contact', route => {
    sent.push(route.request().postDataJSON());
    return route.fulfill({ json: { ok: true } });
  });
  await page.goto(base + '/en');
  const fields = { name: 'Test', email: '', subject: 'Example', message: 'Test message' };
  for (const [key, value] of Object.entries(fields)) await page.locator('#contact-' + key).fill(value);
  const preview = page.locator('#contact-form button[type=submit]');
  await page.waitForFunction(() => typeof window.onTurnstileSuccess === 'function');
  await page.locator('#contact-form [data-sitekey]').waitFor({ state: 'attached' });
  await page.evaluate(() => window.onTurnstileSuccess('first'));
  await preview.click();
  await page.locator('#contact-preview-title').waitFor();
  await page.keyboard.press('Escape');
  assert.equal(sent.length, 0);
  await page.evaluate(() => window.onTurnstileSuccess('second'));
  await preview.click();
  await page.getByRole('dialog').getByRole('button', { name: messages('en').Contact.confirmSend }).click();
  await page.locator('#contact-success-title').waitFor();
  assert.deepEqual(sent, [{ ...fields, token: 'second', locale: 'en' }]);
  assert.equal(await page.locator('#contact-message').inputValue(), '');
  await page.keyboard.press('Escape');
  await page.getByRole('dialog').waitFor({ state: 'hidden' });
});

test('oversized contact submissions are rejected before delivery', async () => {
  const data = {name:'test', email:'', subject:'test', message:'test', token:'test'};
  for (const body of [{...data, token:'x'.repeat(2049)}, {...data, junk:'あ'.repeat(17000)}]) {
    const response = await fetch(base + '/api/contact', { method:'POST', body:JSON.stringify(body) });
    assert.equal(response.status, 400);
  }
});

test('language alternatives, social previews and noindex for administration', async (t) => {
  const page = await fixture(t);
  for (const path of ['/ja', '/en/radar', '/ja/admin/projects', '/ja/admin/inbox']) {
    await page.goto(base + path);
    const canonical = await page.locator('link[rel=canonical]').getAttribute('href');
    assert.equal(new URL(canonical).pathname, path);
    assert.equal(await page.locator('meta[property="og:url"]').getAttribute('content'), canonical);
    const image = await page.locator('meta[property="og:image"]').getAttribute('content');
    assert.equal(await page.locator('meta[name="twitter:image"]').getAttribute('content'), image);
    assert.equal(await page.locator('link[hreflang]').count(), locales.length + 1);
    assert.equal((await page.locator('meta[name="robots"]').getAttribute('content')).includes('noindex'), path.includes('/admin/'));
  }
});

test('articles show each language what it has, and search engines only the languages of the body', async (t) => {
  const page = await fixture(t);
  const cases = [
    ['ja/projects/translated', '元の題名', '元の説明', '元の本文', 'ja', null, ['ja', 'en'], true],
    ['en/projects/translated', 'English title', 'English description', 'English body', 'en', null, ['ja', 'en'], true],
    ['ko/projects/translated', '한국어 제목', 'English description', 'English body', 'en', 'bodyInEnglish', ['ja', 'en'], false],
    ['fr/projects/translated', 'English title', 'English description', 'English body', 'en', 'bodyInEnglish', ['ja', 'en'], false],
    ['en/projects/example', 'Example project', 'Sample description', 'Sample article', 'ja', 'bodyInJapanese', ['ja'], false],
  ];
  for (const [path, title, description, body, bodyLang, note, offered, indexed] of cases) {
    await page.goto(`${base}/${path}`);
    assert.equal(await page.locator('h1').innerText(), title, path);
    assert.ok((await page.title()).startsWith(title + ' |'), path);
    assert.equal(await page.locator('meta[name=description]').getAttribute('content'), description, path);
    assert.equal(await page.locator(`.article-content[lang="${bodyLang}"]`).innerText(), body, path);
    if (note) await page.getByText(messages(path.split('/')[0]).ProjectDetail[note]).waitFor();
    const languages = await page.locator('link[hreflang]').evaluateAll(links => links.map(link => link.hreflang));
    assert.deepEqual(languages, [...offered, 'x-default'], path);
    assert.equal((await page.locator('meta[name="robots"]').getAttribute('content')).includes('noindex'), !indexed, path);
  }
  await page.goto(base + '/ko/projects');
  await page.getByText('한국어 제목').first().waitFor();
  const sitemap = await (await fetch(base + '/sitemap.xml')).text();
  const listed = [...sitemap.matchAll(/\/([\w-]+)\/projects\/(example|translated)</g)].map(match => `${match[1]} ${match[2]}`).sort();
  assert.deepEqual(listed, ['en translated', 'ja example', 'ja translated']);
});

test('article pictures come from this site, where search engines may read them', async () => {
  const html = await (await fetch(base + '/ja/projects/illustrated')).text();
  assert.match(html, /<img[^>]*src="\/media\/diagram"/);
  assert.match(html, /srcSet="\/media\/cover\?w=480 480w/);
  assert.match(html, /property="og:image" content="https:\/\/[^"]*\/media\/cover"/);
  assert.doesNotMatch(html, /<img[^>]*appwrite\.aki\.sh/);
  assert.match(html, /<a href="https:\/\/appwrite\.aki\.sh[^"]*diagram/); // a link stays as written
  assert.match(await (await fetch(base + '/sitemap.xml')).text(), /<image:loc>[^<]*\/media\/cover<\/image:loc>/);

  const get = async (path) => {
    const response = await fetch(base + path, { redirect: 'manual' });
    return [response.status, response.headers.get('content-type'), await response.text()];
  };
  assert.deepEqual(await get('/media/cover'), [200, 'image/png', 'view']);
  assert.deepEqual(await get('/media/cover?w=800'), [200, 'image/webp', 'preview800']);
  for (const path of ['/media/private', '/media/script', '/media/cover?w=801', '/media/..%2Fcover']) {
    assert.equal((await get(path))[0], 404, path);
  }
});

test('translations are edited beside the original and saved with it', async (t) => {
  const writes = [];
  const row = {
    $id: 'edit', $createdAt: '2026-01-01T00:00:00Z', $updatedAt: '2026-01-02T00:00:00Z', title: '元の題名', description: '元の説明',
    content_md: '元の本文', content_json: JSON.stringify([{ type: 'paragraph', content: '元の本文' }]), tags: [], is_published: false, kind: 'project', status: 'idea',
    translations: JSON.stringify({ ko: { title: '한국어 제목', description: '설명' } }),
  };
  const page = await fixture(t, async (req, url) => {
    if (req.method() === 'PATCH') { writes.push(req.postDataJSON()); return { json: row }; }
    if (url.pathname.endsWith('/projects/rows/edit')) return { json: row };
  });
  await page.goto(base + '/ja/admin/projects/edit');
  const title = page.locator('textarea').first();
  assert.equal(await title.inputValue(), '元の題名');
  await page.getByRole('button', { name: '한국어' }).click();
  assert.equal(await title.inputValue(), '한국어 제목');
  assert.equal(await page.locator('.bn-editor:visible').count(), 0);
  await page.getByRole('button', { name: 'English' }).click();
  assert.equal(await title.inputValue(), '');
  await title.fill('English title');
  await page.locator('.bn-editor:visible').click();
  await page.keyboard.type('English body');
  const saved = page.waitForResponse(response => response.request().method() === 'PATCH');
  await page.keyboard.press('Control+s');
  await saved;
  assert.equal(writes.length, 1);
  const { data } = writes[0];
  assert.equal(data.title, '元の題名');
  assert.match(data.content_json, /元の本文/);
  assert.match(data.content_json_en, /English body/);
  assert.match(data.content_md_en, /English body/);
  assert.deepEqual(JSON.parse(data.translations), {
    ko: { title: '한국어 제목', description: '설명' }, en: { title: 'English title', description: '' },
  });
});

test('cached GitHub values remain visible alongside the outage message', async (t) => {
  const page = await fixture(t);
  await page.addInitScript(() => {
    const payload = {
      ok: true, username: 'example', weeklyCommits: 7, streakDays: 7,
      daily: Array.from({length:7}, (_, i) => ({date:'2026-01-0' + (i+1), commits:1})),
      updatedAt: new Date().toISOString(),
    };
    localStorage.setItem('aki:github-momentum:v1', JSON.stringify({payload, cachedAt:Date.now() - 6 * 60_000}));
  });
  await page.goto(base + '/ja');
  await page.getByText(messages('ja').About.momentum.unavailable).first().waitFor({state:'attached'});
  const card = page.getByText(messages('ja').About.momentum.weeklyCommits).first();
  assert.equal(await card.locator('..').locator('p').first().textContent(), '7');
});

test('radar fallback remains usable when the external frame is blocked', async (t) => {
  const page = await fixture(t);
  await page.goto(base + '/ja/radar');
  const link = page.getByRole('link', {name:messages('ja').Radar.openExternal}).last();
  await link.waitFor();
  assert.equal(await link.getAttribute('href'), await page.locator('iframe').getAttribute('src'));
  assert.equal(await link.getAttribute('target'), '_blank');
});

for (const action of ['publish', 'unpublish', 'fail']) {
  test('image access follows article visibility on ' + action, async (t) => {
    const asset = id => 'https://appwrite.aki.sh/v1/storage/buckets/portfolio-assets/files/' + id + '/view';
    const row = {
      $id: 'sample', title: 'Sample', is_published: action === 'unpublish', tags: [],
      $updatedAt: '2026-01-01T00:00:00Z', thumbnail_url: asset('photo'),
      content_json: JSON.stringify([{children:[{props:{url:asset('nested')}}]}]),
      content_md: '![shared](' + asset('shared') + ') [other](' + asset('other').replace('appwrite.aki.sh','other.example') + ')',
    };
    const writes = [];
    const page = await fixture(t, (req, url) => {
      if (url.pathname.includes('/storage/')) {
        const file = url.pathname.split('/').pop();
        if (req.method() === 'PUT') writes.push([file,req.postDataJSON().permissions]);
        return {json:{$permissions:file === 'shared' || row.is_published ? ['read("any")'] : []}};
      }
      if (url.pathname.endsWith('/projects/rows')) {
        return { json: { total:2, rows:[row, {...row,$id:'second',is_published:true,thumbnail_url:asset('shared'),content_json:null}] }};
      }
      if (url.pathname.endsWith('/rows/sample')) {
        if (req.method() === 'PATCH') {
          writes.push(['article',req.postDataJSON().permissions]);
          if (action === 'fail') return {status:503,json:{message:'Offline'}};
        }
        return { json:row };
      }
    });
    await page.goto(base + '/ja/admin/projects');
    const done = page.waitForResponse(r => r.request().method() === 'PATCH');
    await page.getByRole('switch').first().click();
    await done;
    if (action === 'fail') await page.getByText(messages('ja').Dashboard.projects.publishFailed).first().waitFor();
    const acl = action === 'unpublish' ? [] : ['read("any")'];
    assert.deepEqual(writes, [['photo',acl],['nested',acl],['article',acl],
      ...(action === 'fail' ? [['photo',[]],['nested',[]]] : [])]);
  });
}

test('menu keeps focus inside, restores the opener and unlocks on desktop', async (t) => {
  const page = await fixture(t);
  await page.setViewportSize({width:700, height:720});
  await page.goto(base + '/ja');
  const toggle = page.getByRole('button', {name:'Toggle menu'});
  // a click before React takes over the button is lost, which happens on a slow machine
  await toggle.evaluate(async (el) => {
    while (!Object.keys(el).some((key) => key.startsWith('__reactProps'))) await new Promise(requestAnimationFrame);
  });
  await toggle.click();
  await page.waitForSelector('#mobile-site-menu nav button:focus');
  assert.equal(await page.locator('#mobile-site-menu').evaluate(el => getComputedStyle(el).position), 'fixed');
  for (let i = 0; i < 9; i++) {
    await page.keyboard.press('Tab');
    assert.ok(await page.evaluate(() => document.activeElement.matches('#mobile-site-menu button,[aria-controls="mobile-site-menu"]')));
  }
  await page.keyboard.press('Escape');
  await page.waitForSelector('[aria-controls="mobile-site-menu"]:focus');
  await toggle.click();
  await page.waitForSelector('#mobile-site-menu nav button:focus');
  await page.setViewportSize({width:900,height:720});
  await page.waitForSelector('#mobile-site-menu', {state:'hidden'});
  assert.equal(await page.evaluate(() => document.querySelector('main').inert || document.body.style.position === 'fixed'), false);
});

test('compact admin stage buttons and current tab fit a 320px screen', async (t) => {
  const page = await fixture(t, (_, url) => {
    if (url.pathname.endsWith('/active_projects/rows')) return {json:{total:1,rows:[
      {$id:'test',name:'Test',stage:2,display_order:0,is_published:false},
    ]}};
  });
  await page.setViewportSize({width:320,height:760});
  await page.goto(base + '/ja/admin/active');
  await page.getByRole('button', {name:'削除', exact:true}).first().waitFor();
  const controls = page.locator('main nav a[aria-current],main button[aria-pressed],main button[title="削除"]');
  assert.equal(await controls.count(),7);
  for (const el of await controls.all()) {
    const rect = await el.boundingBox();
    assert.ok(rect.x >= 0 && rect.x + rect.width <= 320 && rect.width >= 24 && rect.height >= 24);
  }
});

test('the profile badge counts only what GitHub fetches, and is never cached', async () => {
  const see = (agent, method = 'GET') => fetch(base + '/views.svg', { method, headers: { 'user-agent': agent } });
  const shown = async () => />(\d[\d,]*)<\/text>/.exec(await (await see('Mozilla/5.0')).text())[1];
  assert.equal(await shown(), '1,233');
  const counted = await see('github-camo (abc123)');
  assert.equal(counted.headers.get('content-type'), 'image/svg+xml');
  assert.match(counted.headers.get('cache-control'), /no-store/);
  await see('github-camo (abc123)', 'HEAD');
  await see('Googlebot/2.1');
  assert.equal(await shown(), '1,234');
});

test('public email addresses appear after hydration without exposing rewritable HTML', async t => {
  const page = await fixture(t);
  for (const [path, address] of [['/ja', 'hello@aki.sh'], ['/ja/projects/contact', 'team@example.org']]) {
    const response = await page.goto(base + path);
    const markup = (await response.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
    assert.ok(!markup.includes(address));
    assert.ok(!markup.includes('href="mailto:'));
    await page.locator('footer a[href^="mailto:"]').first().waitFor({state:'attached'});
    await page.getByText(address, {exact:false}).first().waitFor({state:'attached'});
  }
});

test('clock only samples the time service near the footer', async t => {
  const page = await fixture(t);
  let samples = 0;
  await page.route('https://ntp-jp.aki.sh/time', route => {
    samples++;
    return route.fulfill({headers:{'access-control-allow-origin':'*'}, body:String(Date.now()/1000)});
  });
  await page.goto(base + '/ja');
  await page.locator('footer a[href^="mailto:"]').first().waitFor({state:'attached'});
  assert.equal(samples, 0);
  await page.locator('footer').scrollIntoViewIfNeeded();
  await page.locator('footer').getByText(/\d+:\d+:\d+ JST/).waitFor();
  assert.equal(samples, 3);
});

for (const [tab, table] of [['active','active_projects'], ['links','mutual_links']]) {
  test(tab + ' reorder writes only changed positions', async t => {
    const writes = [];
    const page = await fixture(t, (req, url) => {
      if (req.method() === 'PATCH') {
        writes.push([url.pathname.split('/').at(-1), req.postDataJSON().data]);
        return {json:{}};
      }
      if (url.pathname.endsWith('/' + table + '/rows')) {
        const rows = ['a','b','c'].map(($id, display_order) => ({
          $id, display_order, name:$id, url:'https://example.org', stage:1, is_published:true,
        }));
        return {json:{total:rows.length, rows}};
      }
    });
    await page.goto(base + '/en/admin/' + tab);
    const handles = page.getByRole('button', {name:'Drag to reorder'});
    await handles.first().hover();
    const start = await handles.first().boundingBox();
    const end = await handles.nth(1).boundingBox();
    await page.mouse.down();
    await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2 + 8);
    await page.locator('[aria-label="Drag to reorder"][aria-pressed="true"]').first().waitFor();
    await page.mouse.move(end.x + end.width / 2, end.y + end.height / 2, {steps:10});
    await page.getByText(/over droppable area b/).first().waitFor({state:'attached'});
    const saved = ['a','b'].map(id => page.waitForResponse(res =>
      res.request().method() === 'PATCH' && res.url().endsWith('/rows/' + id)));
    await page.mouse.up();
    await Promise.all(saved);
    assert.deepEqual(writes.sort(), [['a',{display_order:1}], ['b',{display_order:0}]]);
  });
}

test('browser errors reach the mocked GlitchTip endpoint without request query parameters', async t => {
  const page = await browser.newPage();
  t.after(() => page.close());
  await page.route('**/*', route => {
    const req = route.request();
    if (new URL(req.url()).origin === base && req.method() === 'GET' && !req.url().startsWith(base + '/api/')) return route.continue();
    if (req.url().startsWith('https://errors.aki.sh/')) return route.fulfill({json:{},headers:{'access-control-allow-origin':'*'}});
    return route.abort();
  });
  await page.goto(base + '/ja?private=sample');
  await page.locator('footer a[href^="mailto:"]').first().waitFor({state:'attached', timeout:10000});
  const sent = page.waitForRequest(req => req.url().startsWith('https://errors.aki.sh/') && req.method() === 'POST', {timeout:5000});
  await page.evaluate(() => window.reportError(new Error('fixture-monitoring-check')));
  const envelope = (await sent).postData();
  assert.match(envelope, /fixture-monitoring-check/);
  const event = JSON.parse(envelope.split('\n')[2]);
  assert.equal(event.request.url, base + '/ja');
  assert.equal(event.user, undefined);
  assert.equal(event.breadcrumbs, undefined);
});

test('archive reload hydrates with the saved home section and restores the correct back label', async t => {
  const page = await fixture(t, undefined, 'Asia/Tokyo');
  const labels = messages('ja').ProjectList;
  await page.goto(base + '/ja/projects');
  for (const [section, label] of [['about', labels.backToAbout], ['timeline', labels.backToActive], ['blog', labels.backToTop]]) {
    await page.evaluate(value => sessionStorage.setItem('homeReferrerHash', value), section);
    await page.reload();
    await page.locator('a.back-link').filter({hasText:label}).first().waitFor();
    assert.equal(await page.locator('a.back-link').first().getAttribute('href'), '/ja');
  }
});

test('scrolling still moves the header highlight after translation replaces navigation text', async t => {
  const page = await fixture(t, undefined, 'Asia/Shanghai');
  await page.setViewportSize({width:1380,height:840});
  await page.goto(base + '/ja');
  await page.locator('footer a[href^="mailto:"]').first().waitFor({state:'attached'});
  const links = page.locator('header nav button.relative');
  const replaced = await links.evaluateAll(buttons => {
    let count = 0;
    for (const button of buttons) {
      for (const node of [...button.childNodes]) {
        if (node.nodeType !== Node.TEXT_NODE) continue;
        const translated = document.createElement('font');
        translated.textContent = node.textContent;
        node.replaceWith(translated);
        count++;
      }
    }
    window.scrollTo({top:document.body.scrollHeight,behavior:'instant'});
    return count;
  });
  assert.ok(replaced > 0);
  await links.last().locator('span.absolute').waitFor({state:'attached'});
  await page.evaluate(() => window.scrollTo({top:0,behavior:'instant'}));
  await links.last().locator('span.absolute').waitFor({state:'detached'});
});

test('article reload restores an archive link without a hydration mismatch', async t => {
  const page = await fixture(t);
  await page.addInitScript(() => sessionStorage.setItem('projectsReferrer','archive'));
  await page.goto(base + '/ja/projects/example');
  const links = page.getByRole('link', {name:messages('ja').ProjectDetail.backToArchive});
  await links.nth(1).waitFor();
  assert.deepEqual(await links.evaluateAll(nodes => nodes.map(a => a.getAttribute('href'))), ['/ja/projects','/ja/projects']);
});

test('clipboard denial and missing clipboard show a selectable fallback', async t => {
  const page = await fixture(t);
  for (const denied of [true,false]) {
    await page.goto(base + '/ja');
    await page.locator('footer a[href^="mailto:"]').first().waitFor({state:'attached'});
    await page.evaluate(deny => {
      Object.defineProperty(navigator, 'clipboard', {
        configurable:true,
        value:deny ? {writeText: async () => {throw new DOMException('Denied','NotAllowedError')}} : undefined,
      });
    }, denied);
    await page.locator('#about').getByRole('button',{name:'Discord',exact:true}).click();
    const toast = page.locator('[data-sonner-toast]');
    await toast.getByText(messages('ja').Contact.copyFailed).waitFor();
    await toast.getByText('@xaki67').waitFor();
  }
});

test('profile has one responsive layout and supports slide navigation with a keyboard', async t => {
  const page = await fixture(t);
  await page.goto(base + '/ja');
  await page.locator('footer a[href^="mailto:"]').first().waitFor({state:'attached'});
  const tabs = page.locator('#about [role=tab]');
  assert.equal(await page.locator('#about img[alt="Aki profile"]').count(),1);
  await page.locator('#about #momentum-fill').waitFor({state:'attached'});
  await tabs.first().focus();
  for (const [key, selected] of [['ArrowRight',1],['Home',0],['ArrowLeft',4],['ArrowRight',0],['End',4]]) {
    await page.keyboard.press(key);
    await page.waitForFunction(i => document.querySelectorAll('#about [role=tab]')[i] === document.activeElement &&
      document.activeElement.getAttribute('aria-selected') === 'true', selected);
  }
  await page.setViewportSize({width:1366,height:900});
  assert.equal(await tabs.last().getAttribute('aria-selected'),'true');
});

test('slideshow has an explicit pause control when motion is enabled', async t => {
  const page = await fixture(t);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto(base + '/ja');
  const labels = messages('ja').About;
  const pause = page.getByRole('button',{name:labels.pauseSlides});
  await pause.focus();
  await page.keyboard.press('Enter');
  await page.getByRole('button',{name:labels.resumeSlides}).waitFor();
  await page.keyboard.press('Enter');
  await pause.waitFor();
});

test('small avatar previews use only supported pixel densities', async () => {
  for (const width of [64,128,192]) {
    const response = await fetch(base + '/media/cover?w=' + width);
    assert.equal(await response.text(), 'preview' + width);
  }
  assert.equal((await fetch(base + '/media/cover?w=65')).status,404);
});

test('production chunks have debug IDs and private maps are not served', async () => {
  const html = await (await fetch(base + '/ja')).text();
  const paths = [...html.matchAll(/src="(\/_next\/static\/chunks\/[^"]+\.js)"/g)].map(m => m[1]);
  const path = paths.find(p => p.includes('turbopack-'));
  assert.ok(path);
  const code = await (await fetch(base + path)).text();
  assert.doesNotMatch(code, /sourceMappingURL=/);
  const id = code.match(/\/\/# debugId=([\da-f-]+)/i)?.[1];
  assert.ok(id);
  const archived = readFileSync(path.replace('/_next/static/', '.next/private-sourcemaps/'), 'utf8');
  const file = archived.match(/sourceMappingURL=([\w.-]+\.js\.map)/)?.[1];
  assert.ok(file);
  const map = JSON.parse(readFileSync('.next/private-sourcemaps/chunks/' + file,'utf8'));
  assert.equal(map.debugId, id);
  for (const location of ['static','private-sourcemaps']) {
    const response = await fetch(base + '/_next/' + location + '/chunks/' + file);
    assert.equal(response.status, 404);
  }
});
