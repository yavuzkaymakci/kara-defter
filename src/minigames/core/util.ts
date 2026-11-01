// Mini oyunların ortak yardımcıları.

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const TAU = Math.PI * 2;

/** Açıyı [0, 2π) aralığına getirir. */
export const normAngle = (a: number) => ((a % TAU) + TAU) % TAU;

/** İki açı arasındaki en kısa fark (−π, π]. */
export function angleDiff(a: number, b: number): number {
  let d = normAngle(a) - normAngle(b);
  if (d > Math.PI) d -= TAU;
  if (d <= -Math.PI) d += TAU;
  return d;
}

/** Tohumlu rastgele sayı üreteci (testler ve tekrar üretilebilir seviyeler için). */
export function seededRandom(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

/** Üstte ince bir süre çubuğu ve yanında kısa etiket çizer. */
export function drawTimeBar(ctx: CanvasRenderingContext2D, width: number, ratio: number, color: string, danger: string) {
  const r = clamp(ratio, 0, 1);
  ctx.fillStyle = 'rgba(138,147,166,0.2)';
  ctx.fillRect(16, 8, width - 32, 5);
  ctx.fillStyle = r < 0.25 ? danger : color;
  ctx.fillRect(16, 8, (width - 32) * r, 5);
}

export function font(size: number, weight = 600, family = 'Inter, system-ui, sans-serif') {
  return `${weight} ${size}px ${family}`;
}

export const TITLE_FONT = 'Oswald, "Arial Narrow", sans-serif';
