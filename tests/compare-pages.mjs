// Start fixture-backed production builds on 3449 (baseline) and 3448 (candidate),
// then run node tests/compare-pages.mjs. Only document and static asset GETs pass.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const ports = [3449, 3448];
const rounds = 8;
const browser = await chromium.launch();

async function sample(port, path) {
  const base = 'http://127.0.0.1:' + port;
  const page = await browser.newPage({
    viewport: { width: 375, height: 812 }, timezoneId: 'Asia/Tokyo', reducedMotion: 'reduce',
  });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.route('**/*', route => {
      const request = route.request();
      const url = new URL(request.url());
      const local = url.origin === base && (url.pathname === path || url.pathname.startsWith('/_next/static/'));
      return local && request.method() === 'GET' ? route.continue() : route.abort();
    });
    const response = await page.goto(base + path);
    assert.equal(response.status(), 200);
    await page.locator(path === '/ja' ? '#about' : 'article').first().waitFor({ state: 'attached' });
    await page.waitForFunction(() => performance.getEntriesByName('first-contentful-paint').length > 0);
    // Allow late chunks to settle before counting bytes. Recorded timings exclude this delay.
    await page.waitForTimeout(500);
    assert.deepEqual(errors, []);
    return await page.evaluate(() => {
      const assets = performance.getEntriesByType('resource');
      const bytes = ext => assets.filter(r => new URL(r.name).pathname.endsWith(ext))
        .reduce((sum, r) => sum + r.decodedBodySize, 0);
      return {
        jsBytes: bytes('.js'), cssBytes: bytes('.css'),
        fcpMs: performance.getEntriesByName('first-contentful-paint')[0].startTime,
        loadMs: performance.getEntriesByType('navigation')[0].loadEventEnd,
      };
    });
  } finally {
    await page.close();
  }
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length / 2;
  return (sorted[mid - 1] + sorted[mid]) / 2;
}

try {
  for (const path of ['/ja', '/en/projects/example']) {
    const results = new Map(ports.map(port => [port, []]));
    for (const port of ports) await sample(port, path);
    for (let round = 0; round < rounds; round++) {
      for (const port of round % 2 ? [...ports].reverse() : ports) {
        results.get(port).push(await sample(port, path));
      }
    }
    for (const [port, samples] of results) {
      const medians = Object.fromEntries(Object.keys(samples[0]).map(k => [k, median(samples.map(row => row[k]))]));
      console.log(JSON.stringify({ path, port, medians, samples }));
    }
  }
} finally {
  await browser.close();
}
