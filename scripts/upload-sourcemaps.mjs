import { execFileSync } from 'node:child_process';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

// Run on the private build artifact. A public chunk can have a different name than its source map.
const directory = '.next/private-sourcemaps/chunks';
const files = await readdir(directory);
let verified = 0;
for (const file of files.filter(name => name.endsWith('.js'))) {
  const js = await readFile(join(directory, file), 'utf8');
  const id = js.match(/^\/\/# debugId=([\da-f-]+)$/im)?.[1];
  const name = js.match(/^\/\/# sourceMappingURL=([\w.-]+\.js\.map)$/m)?.[1];
  if (!name || !id) throw new Error(`Missing debug ID or source map for ${file}`);
  const map = JSON.parse(await readFile(join(directory, name), 'utf8'));
  if (map.debugId !== id) throw new Error(`Unmatched source map for ${file}`);
  verified++;
}
if (!verified) throw new Error('No paired source maps. Run npm run build first.');
console.log(`Verified ${verified} JavaScript source maps`);

if (!process.argv.includes('--check')) {
  if (!process.env.SENTRY_AUTH_TOKEN) throw new Error('SENTRY_AUTH_TOKEN must be supplied by the deployment environment.');
  const build = (await readFile('.next/BUILD_ID', 'utf8')).trim();
  if (!/^[a-zA-Z0-9_-]{1,100}$/.test(build)) throw new Error('Invalid Next.js build ID');
  const url = 'https://errors.aki.sh';
  execFileSync('glitchtip-cli', [
    '--url', url, 'sourcemaps', 'upload', directory, '--org', 'main', '--project', 'akis-portfolio',
    '--release', `portfolio@${build}`, '--url-prefix', '~/_next/static/chunks', '--wait',
  ], { stdio: 'inherit', env: { ...process.env, SENTRY_URL: url } });
}
