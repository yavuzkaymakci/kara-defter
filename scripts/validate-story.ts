// npm run validate — content/**/*.json dosyalarını tarar.
// 1. aşama: yalnızca JSON sözdizimini denetler. 8.5'teki tam kontroller 2. aşamada src/engine/validator.ts ile gelir.
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = join(import.meta.dirname, '..');
const contentDir = join(root, 'content');

const files = readdirSync(contentDir, { recursive: true, encoding: 'utf-8' })
  .filter((f) => f.endsWith('.json'))
  .map((f) => join(contentDir, f));

let errors = 0;
for (const file of files) {
  try {
    JSON.parse(readFileSync(file, 'utf-8'));
  } catch (e) {
    errors++;
    console.error(`HATA  ${relative(root, file)}: ${(e as Error).message}`);
  }
}

console.log(`${files.length} içerik dosyası tarandı, ${errors} hata.`);
process.exit(errors > 0 ? 1 : 0);
