// npm run validate — content/**/*.json dosyalarını GAME_DESIGN.md 8.5'e göre denetler.
// Hata varsa 1 ile çıkar; `npm run build` bunu çalıştırdığı için hatalı içerik yayına çıkamaz.
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { validateContent, type Issue } from '../src/engine/validator';
import type { ContentFile } from '../src/engine/story';
import { BACKGROUND_KEYS } from '../src/theme/backgrounds';

const root = join(import.meta.dirname, '..');
const contentDir = join(root, 'content');

const paths = readdirSync(contentDir, { recursive: true, encoding: 'utf-8' })
  .filter((f) => f.endsWith('.json'))
  .map((f) => join(contentDir, f))
  .sort();

const files: ContentFile[] = [];
let parseErrors = 0;
for (const p of paths) {
  const rel = relative(root, p).replaceAll('\\', '/');
  try {
    files.push({ path: rel, data: JSON.parse(readFileSync(p, 'utf-8')) });
  } catch (e) {
    parseErrors++;
    console.error(`HATA   ${rel}: JSON okunamadı: ${(e as Error).message}`);
  }
}

const report = validateContent(files, { backgroundKeys: BACKGROUND_KEYS });

const print = (label: string, list: Issue[]) => {
  for (const i of list) console.log(`${label} ${i.file}${i.where ? ` [${i.where}]` : ''}: ${i.message}`);
};
print('HATA  ', report.errors);
print('UYARI ', report.warnings);

const errorCount = report.errors.length + parseErrors;
console.log(
  `\n${files.length} dosya, ${report.chapterCount} bölüm, ${report.sceneCount} yan sahne, ${report.nodeCount} düğüm tarandı: ` +
    `${errorCount} hata, ${report.warnings.length} uyarı.`,
);
process.exit(errorCount > 0 ? 1 : 0);
