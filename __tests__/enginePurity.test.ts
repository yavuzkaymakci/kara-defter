import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// src/engine/ saf TypeScript olmalı: UI kütüphanesi, tarayıcı ya da Vite'a özgü API kullanamaz.
const engineDir = join(import.meta.dirname, '..', 'src', 'engine');
const FORBIDDEN = [
  /from ['"]react/,
  /from ['"]zustand/,
  /from ['"]framer-motion/,
  /\bwindow\./,
  /\bdocument\./,
  /\blocalStorage\b/,
  /\bnavigator\./,
  /import\.meta\.(env|glob)/,
];

describe('src/engine saflığı', () => {
  const files = readdirSync(engineDir).filter((f) => f.endsWith('.ts'));

  it.each(files)('%s UI veya tarayıcıya bağımlı değil', (file) => {
    const src = readFileSync(join(engineDir, file), 'utf-8');
    for (const pattern of FORBIDDEN) expect(src, `${file} içinde ${pattern}`).not.toMatch(pattern);
  });
});
