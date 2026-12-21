// Regenera assets/icon.png (logo limpa Império Pro, 256x256) a partir da
// fonte texto icon.png.base64.txt. O PNG binário não é versionado: o
// conector de publicação só grava UTF-8, então a arte vive como base64
// texto e o binário é gerado no empacotamento (prepackage).
import { existsSync, lstatSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const source = new URL('../assets/icon.png.base64.txt', import.meta.url);
const target = new URL('../assets/icon.png', import.meta.url);
// A symlinked assets/ directory or icon.png target would make the
// write below land outside the package while packaging ships without
// (or with a stale) icon, exiting 0.
const assetsDir = new URL('../assets/', import.meta.url);
for (const [label, url] of [
  ['assets directory', assetsDir],
  ['icon.png target', target],
]) {
  if (existsSync(url)) {
    const lst = lstatSync(url);
    const expectedDir = label === 'assets directory';
    if (
      lst.isSymbolicLink() ||
      (expectedDir ? !lst.isDirectory() : !lst.isFile())
    ) {
      throw new Error(
        `Refusing to generate icon through ${label} (${url.pathname}): ` +
          'it is not a real ' +
          (expectedDir ? 'directory' : 'file') +
          ' (symlink or wrong type). Remove it and re-run.',
      );
    }
  }
}
const png = Buffer.from(
  readFileSync(source, 'utf8').replace(/\s+/g, ''),
  'base64',
);
const sha256 = createHash('sha256').update(png).digest('hex');
const expected =
  '12bff0643b2bd7ec17ca822c82352b26d10156023423671e1ed19f707d0e7ad1';
if (sha256 !== expected) {
  throw new Error(`icon.png sha256 mismatch: ${sha256} (expected ${expected})`);
}
writeFileSync(target, png);
console.log(`icon.png generated: ${png.length} bytes, sha256 ${sha256}`);
