import { haptic } from '../../platform/haptics';
import { colors } from '../../theme/colors';
import type { MiniGame, MiniGameConfig, MiniGameOutcome } from '../core/types';
import { drawTimeBar, font, roundRect, TITLE_FONT } from '../core/util';

/** Bir parça: [sütun, satır] hücre ofsetleri. */
export type Shape = [number, number][];

const EASY: Shape[] = [
  [[0, 0]],
  [[0, 0], [1, 0]],
  [[0, 0], [0, 1]],
  [[0, 0], [1, 0], [0, 1], [1, 1]],
  [[0, 0], [1, 0], [2, 0]],
  [[0, 0], [0, 1], [0, 2]],
];
const HARD: Shape[] = [
  [[0, 0], [0, 1], [1, 1]],
  [[1, 0], [1, 1], [0, 1]],
  [[0, 0], [1, 0], [2, 0], [1, 1]],
  [[0, 0], [1, 0], [1, 1], [2, 1]],
  [[0, 0], [0, 1], [0, 2], [1, 2]],
];
const CONTAINER_COLORS = ['#3a4a6b', '#7a3b2e', '#2f5d50', '#8a6a2a', '#4b3a63'];

export const TRAY_SIZE = 3;
export const TRASH_PENALTY = 3;

interface Piece {
  shape: Shape;
  color: string;
}

/**
 * Yük Yerleştirme: tepsideki konteyner bloklarını sürükleyip ambar ızgarasına yerleştir.
 * Sonuç doluluk oranına göre: %85+ başarı, %60+ kısmi.
 */
export class CargoGame implements MiniGame {
  outcome: MiniGameOutcome | null = null;

  readonly cols = 6;
  readonly rows = 7;
  readonly timeLimit: number;
  readonly grid: (string | null)[][];
  readonly tray: (Piece | null)[] = [];
  elapsed = 0;

  private dragging: { slot: number; x: number; y: number } | null = null;
  private layout = { gx: 0, gy: 0, cell: 30, trayY: 0, slotW: 0, trashX: 0, width: 0, height: 0 };
  private placedFlash = 0;

  constructor(private readonly config: MiniGameConfig) {
    this.timeLimit = 62 - 5 * (config.difficulty - 1);
    this.grid = Array.from({ length: this.rows }, () => Array<string | null>(this.cols).fill(null));
    for (let i = 0; i < TRAY_SIZE; i++) this.tray.push(this.randomPiece());
  }

  private randomPiece(): Piece {
    const r = this.config.rand;
    const hardChance = 0.1 + 0.1 * this.config.difficulty;
    const pool = r() < hardChance ? HARD : EASY;
    return { shape: pool[Math.floor(r() * pool.length)], color: CONTAINER_COLORS[Math.floor(r() * CONTAINER_COLORS.length)] };
  }

  get fill(): number {
    let filled = 0;
    for (const row of this.grid) for (const c of row) if (c) filled++;
    return filled / (this.cols * this.rows);
  }

  canPlace(shape: Shape, col: number, row: number): boolean {
    return shape.every(([dx, dy]) => {
      const c = col + dx;
      const r = row + dy;
      return c >= 0 && r >= 0 && c < this.cols && r < this.rows && !this.grid[r][c];
    });
  }

  /** Parçayı yerleştirir; başarılıysa tepsi yenilenir. */
  place(slot: number, col: number, row: number): boolean {
    const piece = this.tray[slot];
    if (!piece || !this.canPlace(piece.shape, col, row)) return false;
    for (const [dx, dy] of piece.shape) this.grid[row + dy][col + dx] = piece.color;
    this.tray[slot] = this.randomPiece();
    this.placedFlash = 1;
    haptic('light');
    if (this.fill >= 1) this.finish();
    return true;
  }

  trash(slot: number) {
    this.tray[slot] = this.randomPiece();
    this.elapsed += TRASH_PENALTY;
    haptic('warning');
  }

  resize(width: number, height: number) {
    const cell = Math.floor(Math.min((width - 32) / this.cols, (height * 0.58) / this.rows));
    const gx = (width - cell * this.cols) / 2;
    const gy = 64;
    const trayY = gy + cell * this.rows + 28;
    const slotW = (width - 32) / (TRAY_SIZE + 1);
    this.layout = { gx, gy, cell, trayY, slotW, trashX: 16 + slotW * TRAY_SIZE, width, height };
  }

  update(dt: number) {
    if (this.outcome) return;
    this.elapsed += dt;
    this.placedFlash = Math.max(0, this.placedFlash - dt * 4);
    if (this.elapsed >= this.timeLimit) this.finish();
  }

  private finish() {
    const fill = this.fill;
    const score = Math.round(fill * 100);
    this.outcome = { result: fill >= 0.85 ? 'success' : fill >= 0.6 ? 'partial' : 'fail', score };
  }

  private slotAt(x: number, y: number): number | 'trash' | null {
    const { trayY, slotW, height } = this.layout;
    if (y < trayY - 10 || y > height) return null;
    const i = Math.floor((x - 16) / slotW);
    if (i >= 0 && i < TRAY_SIZE) return i;
    if (i === TRAY_SIZE) return 'trash';
    return null;
  }

  /** Sürüklenen parçanın sol üst hücresi (parça parmağın üstünde durur ki parmak kapatmasın). */
  private dropCell(piece: Piece, x: number, y: number): [number, number] {
    const { gx, gy, cell } = this.layout;
    const w = Math.max(...piece.shape.map(([dx]) => dx)) + 1;
    const h = Math.max(...piece.shape.map(([, dy]) => dy)) + 1;
    const px = x - (w * cell) / 2;
    const py = y - 70 - (h * cell) / 2;
    return [Math.round((px - gx) / cell), Math.round((py - gy) / cell)];
  }

  pointerDown(x: number, y: number) {
    const slot = this.slotAt(x, y);
    if (typeof slot === 'number' && this.tray[slot]) this.dragging = { slot, x, y };
  }

  pointerMove(x: number, y: number) {
    if (this.dragging) {
      this.dragging.x = x;
      this.dragging.y = y;
    }
  }

  pointerUp(x: number, y: number) {
    const drag = this.dragging;
    this.dragging = null;
    if (!drag) return;
    const piece = this.tray[drag.slot]!;
    if (this.slotAt(x, y) === 'trash') return this.trash(drag.slot);
    const [c, r] = this.dropCell(piece, x, y);
    if (!this.place(drag.slot, c, r) && y < this.layout.trayY - 10) haptic('tick');
  }

  private drawPiece(ctx: CanvasRenderingContext2D, piece: Piece, x: number, y: number, cell: number, alpha = 1) {
    ctx.globalAlpha = alpha;
    for (const [dx, dy] of piece.shape) {
      ctx.fillStyle = piece.color;
      roundRect(ctx, x + dx * cell + 1, y + dy * cell + 1, cell - 2, cell - 2, 3);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 4; i++) {
        const lx = x + dx * cell + (cell * i) / 4;
        ctx.beginPath();
        ctx.moveTo(lx, y + dy * cell + 4);
        ctx.lineTo(lx, y + dy * cell + cell - 4);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  render(ctx: CanvasRenderingContext2D, w: number, h: number) {
    const { gx, gy, cell, trayY, slotW, trashX } = this.layout;
    ctx.fillStyle = colors.bg;
    ctx.fillRect(0, 0, w, h);

    // Başlık: doluluk ve süre
    ctx.textAlign = 'left';
    ctx.fillStyle = colors.text;
    ctx.font = font(20, 700, TITLE_FONT);
    ctx.fillText(`%${Math.round(this.fill * 100)}`, 16, 46);
    ctx.textAlign = 'right';
    ctx.fillStyle = colors.textDim;
    ctx.font = font(13);
    ctx.fillText(`Hedef %85 · ${Math.max(0, Math.ceil(this.timeLimit - this.elapsed))} sn`, w - 16, 46);
    drawTimeBar(ctx, w, 1 - this.elapsed / this.timeLimit, colors.accent, colors.danger);

    // Ambar
    ctx.fillStyle = '#121828';
    ctx.fillRect(gx - 6, gy - 6, cell * this.cols + 12, cell * this.rows + 12);
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const color = this.grid[r][c];
        if (color) {
          this.drawPiece(ctx, { shape: [[0, 0]], color }, gx + c * cell, gy + r * cell, cell);
        } else {
          ctx.strokeStyle = 'rgba(138,147,166,0.12)';
          ctx.strokeRect(gx + c * cell + 0.5, gy + r * cell + 0.5, cell - 1, cell - 1);
        }
      }
    }
    if (this.placedFlash > 0) {
      ctx.strokeStyle = `rgba(242,153,74,${this.placedFlash})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(gx - 6, gy - 6, cell * this.cols + 12, cell * this.rows + 12);
    }

    // Sürüklenen parçanın gölgesi
    const drag = this.dragging;
    if (drag) {
      const piece = this.tray[drag.slot]!;
      const [c, r] = this.dropCell(piece, drag.x, drag.y);
      if (this.canPlace(piece.shape, c, r)) this.drawPiece(ctx, piece, gx + c * cell, gy + r * cell, cell, 0.35);
    }

    // Tepsi
    const small = Math.min(cell * 0.6, (slotW - 24) / 3);
    for (let i = 0; i < TRAY_SIZE; i++) {
      const sx = 16 + i * slotW;
      ctx.fillStyle = colors.surface;
      roundRect(ctx, sx + 4, trayY, slotW - 8, h - trayY - 12, 10);
      ctx.fill();
      const piece = this.tray[i];
      if (piece && drag?.slot !== i) {
        const pw = (Math.max(...piece.shape.map(([dx]) => dx)) + 1) * small;
        const ph = (Math.max(...piece.shape.map(([, dy]) => dy)) + 1) * small;
        this.drawPiece(ctx, piece, sx + (slotW - pw) / 2, trayY + (h - trayY - 12 - ph) / 2, small);
      }
    }
    // Çöp
    ctx.strokeStyle = 'rgba(229,72,77,0.5)';
    ctx.setLineDash([5, 4]);
    roundRect(ctx, trashX + 4, trayY, slotW - 8, h - trayY - 12, 10);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = colors.danger;
    ctx.textAlign = 'center';
    ctx.font = font(12);
    ctx.fillText('Çöpe at', trashX + slotW / 2, trayY + (h - trayY) / 2 - 4);
    ctx.fillText(`−${TRASH_PENALTY} sn`, trashX + slotW / 2, trayY + (h - trayY) / 2 + 12);

    // Parmaktaki parça
    if (drag) {
      const piece = this.tray[drag.slot]!;
      const pw = (Math.max(...piece.shape.map(([dx]) => dx)) + 1) * cell;
      const ph = (Math.max(...piece.shape.map(([, dy]) => dy)) + 1) * cell;
      this.drawPiece(ctx, piece, drag.x - pw / 2, drag.y - 70 - ph / 2, cell, 0.9);
    }
  }
}
