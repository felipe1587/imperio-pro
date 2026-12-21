// Regenera assets/icon.png (logo limpa Império Pro, 256x256) a partir da
// fonte texto icon.png.base64.txt. O PNG binário não é versionado: o
// conector de publicação só grava UTF-8, então a arte vive como base64
// texto e o binário é gerado no empacotamento (prepackage).
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const source = new URL('../assets/icon.png.base64.txt', import.meta.url);
const target = new URL('../assets/icon.png', import.meta.url);
const png = Buffer.from(readFileSync(source, 'utf8').replace(/\s+/g, ''), 'base64');
const sha256 = createHash('sha256').update(png).digest('hex');
const expected = '12bff0643b2bd7ec17ca822c82352b26d10156023423671e1ed19f707d0e7ad1';
if (sha256 !== expected) {
  throw new Error(`icon.png sha256 mismatch: ${sha256} (expected ${expected})`);
}
writeFileSync(target, png);
console.log(`icon.png generated: ${png.length} bytes, sha256 ${sha256}`);
