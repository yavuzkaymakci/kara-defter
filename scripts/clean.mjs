// dist/ klasörünü siler (npm run build öncesi).
// Neden fs.rmSync değil: Windows'ta Node 24, yolunda ASCII dışı karakter olan klasörlerde (örn. "oyunlarım")
// özyinelemeli rmSync'i hata vermeden atlıyor; Vite'ın emptyOutDir'i de bu yüzden çalışmıyor.
// Tek tek unlink/rmdir doğru çalışıyor.
import { existsSync, readdirSync, rmdirSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';

function removeTree(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) removeTree(p);
    else unlinkSync(p);
  }
  rmdirSync(dir);
}

const target = join(import.meta.dirname, '..', 'dist');
if (existsSync(target)) removeTree(target);
