import { execFileSync } from 'node:child_process';
import { mkdir, readFile, readdir, rename, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
execFileSync(process.execPath, [require.resolve('next/dist/bin/next'), 'build', ...process.argv.slice(2)], {
  env: { ...process.env, PRIVATE_SOURCE_MAPS: '1' },
  stdio: 'inherit',
});

// Turbopack's .map filenames can differ from their JS filenames. Preserve the references
// in a private copy for GlitchTip, and keep maps and their URLs out of the served assets.
const root = '.next/static';
const archive = '.next/private-sourcemaps';
const assets = await readdir(root, { recursive: true });
for (const file of assets) {
  if (!/\.(?:js|css)(?:\.map)?$/.test(file)) continue;
  const src = join(root, file);
  const dest = join(archive, file);
  await mkdir(dirname(dest), { recursive: true });
  if (file.endsWith('.map')) {
    await rename(src, dest);
    continue;
  }
  const original = await readFile(src, 'utf8');
  const served = original.replace(/^\/\/# sourceMappingURL=[^\r\n]+$|^\/\*# sourceMappingURL=[^\r\n]+\*\/$/gm, '');
  if (served !== original) {
    await writeFile(dest, original);
    await writeFile(src, served);
  }
}
