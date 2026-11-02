# Kara Defter

Hikaye odaklı, mobil öncelikli bir gerilim oyunu (PWA). Kaybolan abisinin 750.000 TL'lik borcunu 30 günde ödemek zorunda kalan Ege, geleceği yazan gizemli bir defterin peşine düşer. Seçimler + mini oyunlar + bayrak (flag) tabanlı gecikmeli sonuçlar. Vite + React + TypeScript, zustand (persist), framer-motion, Canvas 2D mini oyunlar; Netlify'da yayınlanır.

**Tasarım kararları için GAME_DESIGN.md'ye bak.** O dosya projenin tek doğru kaynağıdır; küçük kararlar "12. Uygulama Notları" bölümüne eklenir, büyük kararlar (hikaye, yeni sistem, mimari) önce kullanıcıya sorulur.

## Komutlar

```bash
npm run dev -- --host   # yerel geliştirme; aynı Wi-Fi'daki telefondan http://<bilgisayar-ip>:5173
npm test                # vitest birim testleri (__tests__/)
npm run validate        # content/**/*.json hikaye doğrulayıcı (GAME_DESIGN.md 8.5)
npm run build           # validate + tsc + vite build → dist/
npm run icons           # PWA ikonlarını public/icons altına yeniden üretir
```

## Kurallar

- `src/engine/` saf TypeScript'tir; React veya tarayıcı API'si import etmez ve vitest ile test edilir.
- Hikaye metni koda gömülmez, `content/season1/*.json` içinde yaşar. İçerik değişikliğinden sonra `npm run validate` hatasız geçmeli.
- İçerik dosya türleri: bölüm (`chapterNN.json`: `startNode` + `nodes`), `side_scenes.json` (`scenes`), `hub_events.json` (`hubEvents`), `notebook.json` (`entries`), `characters.json` (`characters`). Arka plan anahtarları `src/theme/backgrounds.ts` içinde.
- Mini oyunlar `src/minigames/<oyun>/` altında React'tan bağımsız sınıflardır; `MiniGameHost` ortak akışı yönetir. Debug menüsündeki "Mini" sekmesi her oyunu doğrudan açar.
- Mobil: dikey ekran, dokunma alanları en az 56px (`--touch-min`), `100dvh`, safe area (`--safe-*`). Kaydırılması gereken alanlara `.scroll`, kaydırılmaması gereken oyun alanlarına `.no-touch` sınıfı verilir.
- Renkler `src/theme/tokens.css` (CSS) ve `src/theme/colors.ts` (canvas) içinde; ikisi aynı tutulur.
- Dış görsel dosyası yok (PWA ikonları hariç). Görsel kimlik (GAME_DESIGN.md 13): noir çizgi roman; `src/art/` altında portreler (`Portrait.tsx`), katmanlı mekanlar (`Location.tsx`), sinematik sunumlar (`Presentation.tsx`) ve bölüm kapakları (`ChapterCover.tsx`). Animasyonlarda yalnızca `transform`/`opacity`; SVG/CSS filtre ve blur kullanılmaz. Hareketli her efekt `.fx-reduced` altında kapatılmalı.
- Debug menüsü → Mini → Galeri: tüm portre ifadeleri, mekanlar, sunumlar ve kapaklar.
- Geliştirici menüsü yalnızca `import.meta.env.DEV` veya `?debug=1` ile açılır.
- Windows notu: proje yolunda "ı" olduğu için Node'un özyinelemeli `fs.rmSync`'i burada sessizce çalışmıyor; `dist/` temizliği `scripts/clean.mjs` ile yapılır.
