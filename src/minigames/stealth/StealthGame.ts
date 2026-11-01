import { haptic } from '../../platform/haptics';
import { colors } from '../../theme/colors';
import type { MiniGame, MiniGameConfig, MiniGameOutcome } from '../core/types';
import { font, roundRect, TITLE_FONT } from '../core/util';

export type Cell = [number, number];

export interface Guard {
  path: Cell[];
  index: number;
  dir: 1 | -1;
}

export const MAX_SPOTS = 2;
/** Takip modunda hedeften en fazla bu kadar (Manhattan) uzak kalınabilir. */
export const FOLLOW_RANGE = 5;

const key = ([c, r]: Cell) => `${c},${r}`;
const same = (a: Cell, b: Cell) => a[0] === b[0] && a[1] === b[1];
const manhattan = (a: Cell, b: Cell) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);

/**
 * Gizlenme: ızgarada sıra tabanlı ilerle (yan kareye dokun = adım, kendine dokun = bekle).
 * Devriyelerin görüş konisine girme, hedef kareye ulaş.
 * params.mode = "follow": hedefi (Leyla) fark edilmeden izle; çok uzaklaşırsan kaybedersin.
 */
export class StealthGame implements MiniGame {
  outcome: MiniGameOutcome | null = null;

  readonly cols = 7;
  readonly rows = 11;
  readonly follow: boolean;
  readonly maxTurns: number;
  walls = new Set<string>();
  guards: Guard[] = [];
  player: Cell;
  readonly start: Cell;
  goal: Cell = [3, 0];
  spots = 0;
  turns = 0;

  /** Takip modu */
  targetPath: Cell[] = [];
  targetIndex = 0;
  lookBack = false;
  lookBackWarning = false;
  lostTurns = 0;
  private nextLookBack = 5;

  private flash = 0;
  private layout = { gx: 0, gy: 0, cell: 40 };

  constructor(private readonly config: MiniGameConfig) {
    this.follow = config.params?.mode === 'follow';
    this.start = [3, this.rows - 1];
    this.player = [...this.start];
    this.maxTurns = this.follow ? 90 : 70 - 4 * config.difficulty;
    this.generate();
  }

  isFree([c, r]: Cell): boolean {
    return c >= 0 && r >= 0 && c < this.cols && r < this.rows && !this.walls.has(key([c, r]));
  }

  private bfs(from: Cell, to: Cell): Cell[] | null {
    const prev = new Map<string, Cell | null>([[key(from), null]]);
    const queue: Cell[] = [from];
    while (queue.length) {
      const cur = queue.shift()!;
      if (same(cur, to)) {
        const path: Cell[] = [];
        for (let c: Cell | null = cur; c; c = prev.get(key(c)) ?? null) path.unshift(c);
        return path;
      }
      for (const [dc, dr] of [[0, -1], [1, 0], [-1, 0], [0, 1]] as Cell[]) {
        const n: Cell = [cur[0] + dc, cur[1] + dr];
        if (this.isFree(n) && !prev.has(key(n))) {
          prev.set(key(n), cur);
          queue.push(n);
        }
      }
    }
    return null;
  }

  private generate() {
    const r = this.config.rand;
    for (let attempt = 0; attempt < 60; attempt++) {
      this.walls.clear();
      const blocks = 7 + this.config.difficulty;
      for (let i = 0; i < blocks; i++) {
        const w = r() < 0.5 ? 2 : 1;
        const h = w === 1 ? 2 : r() < 0.4 ? 2 : 1;
        const c0 = Math.floor(r() * (this.cols - w + 1));
        const r0 = 1 + Math.floor(r() * (this.rows - 2 - h));
        for (let dc = 0; dc < w; dc++) for (let dr = 0; dr < h; dr++) this.walls.add(key([c0 + dc, r0 + dr]));
      }
      this.goal = [Math.floor(r() * this.cols), 0];
      this.walls.delete(key(this.goal));
      this.walls.delete(key(this.start));
      if (!this.bfs(this.start, this.goal)) continue;

      if (this.follow) {
        const tStart: Cell = [this.start[0], this.rows - 3];
        if (!this.isFree(tStart)) continue;
        const path = this.bfs(tStart, this.goal);
        if (!path || path.length < 8) continue;
        this.targetPath = path;
      }
      this.placeGuards(this.follow ? (this.config.difficulty >= 3 ? 1 : 0) : 2 + Math.floor(this.config.difficulty / 2));
      return;
    }
    // Çok nadir: boş harita
    this.walls.clear();
    if (this.follow) this.targetPath = this.bfs([this.start[0], this.rows - 3], this.goal)!;
  }

  /** Devriyeler 3+ karelik boş yatay/dikey hatlarda gidip gelir; başlangıç ve hedefe yakın satırlardan uzak durur. */
  private placeGuards(count: number) {
    const r = this.config.rand;
    const pathCells = new Set(this.targetPath.map(key));
    for (let tries = 0; this.guards.length < count && tries < 200; tries++) {
      const horizontal = r() < 0.7;
      const line: Cell[] = [];
      if (horizontal) {
        const row = 2 + Math.floor(r() * (this.rows - 5));
        let c = Math.floor(r() * this.cols);
        while (c > 0 && this.isFree([c - 1, row])) c--;
        for (; c < this.cols && this.isFree([c, row]); c++) line.push([c, row]);
      } else {
        const col = Math.floor(r() * this.cols);
        let row = 2 + Math.floor(r() * (this.rows - 5));
        while (row > 2 && this.isFree([col, row - 1])) row--;
        for (; row < this.rows - 3 && this.isFree([col, row]); row++) line.push([col, row]);
      }
      if (line.length < 3) continue;
      if (this.guards.some((g) => g.path.some((p) => line.some((l) => same(p, l))))) continue;
      if (this.follow && line.some((l) => pathCells.has(key(l)))) continue;
      this.guards.push({ path: line, index: Math.floor(r() * line.length), dir: r() < 0.5 ? 1 : -1 });
    }
  }

  guardPos(g: Guard): Cell {
    return g.path[g.index];
  }

  guardFacing(g: Guard): Cell {
    const a = g.path[0];
    const b = g.path[1];
    const step: Cell = [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])];
    return [step[0] * g.dir, step[1] * g.dir];
  }

  /** Bir bakış konisi: ileri doğru `range` kare, 2. kareden itibaren yanlara birer kare. Duvarlar görüşü keser. */
  cone(from: Cell, facing: Cell, range: number): Set<string> {
    const seen = new Set<string>();
    const side: Cell = [facing[1], facing[0]];
    for (let k = 1; k <= range; k++) {
      const c: Cell = [from[0] + facing[0] * k, from[1] + facing[1] * k];
      if (!this.isFree(c)) break;
      seen.add(key(c));
      if (k >= 2) {
        for (const s of [1, -1]) {
          const sc: Cell = [c[0] + side[0] * s, c[1] + side[1] * s];
          if (this.isFree(sc)) seen.add(key(sc));
        }
      }
    }
    return seen;
  }

  visionCells(): Set<string> {
    const range = 3 + (this.config.difficulty >= 4 ? 1 : 0);
    const all = new Set<string>();
    for (const g of this.guards) {
      all.add(key(this.guardPos(g)));
      for (const c of this.cone(this.guardPos(g), this.guardFacing(g), range)) all.add(c);
    }
    if (this.follow && this.lookBack) {
      for (const c of this.cone(this.targetPos, [0, 1], 4)) all.add(c);
    }
    return all;
  }

  get targetPos(): Cell {
    return this.targetPath[Math.min(this.targetIndex, this.targetPath.length - 1)];
  }

  private stepGuards() {
    for (const g of this.guards) {
      const next = g.index + g.dir;
      if (next < 0 || next >= g.path.length) g.dir = (g.dir * -1) as 1 | -1;
      g.index += g.dir;
    }
  }

  private stepTarget() {
    if (this.lookBackWarning) {
      this.lookBackWarning = false;
      this.lookBack = true;
      return;
    }
    this.lookBack = false;
    if (this.turns >= this.nextLookBack && this.targetIndex < this.targetPath.length - 2) {
      this.lookBackWarning = true;
      this.nextLookBack = this.turns + 4 + Math.floor(this.config.rand() * 3) - Math.floor(this.config.difficulty / 3);
      return;
    }
    if (this.targetIndex < this.targetPath.length - 1) this.targetIndex++;
  }

  private spotted() {
    this.spots++;
    this.flash = 1;
    haptic('warning');
    if (this.spots >= MAX_SPOTS) return this.finish('fail');
    // Normal modda alarm: başa dönersin. Takipte hedef sadece hızlanır (sen geride kalırsın).
    if (!this.follow) this.player = [...this.start];
  }

  /** Oyuncu hamlesi. dc/dr: −1, 0, 1 (ikisi de 0 ise bekle). */
  move(dc: number, dr: number) {
    if (this.outcome) return;
    const next: Cell = [this.player[0] + dc, this.player[1] + dr];
    if ((dc || dr) && (!this.isFree(next) || (this.follow && same(next, this.targetPos)))) {
      haptic('tick');
      return;
    }
    this.player = next;
    this.turns++;

    if (this.visionCells().has(key(this.player))) return this.spotted();
    if (!this.follow && same(this.player, this.goal)) return this.finish(this.spots === 0 ? 'success' : 'partial');

    this.stepGuards();
    if (this.follow) this.stepTarget();
    if (this.visionCells().has(key(this.player))) return this.spotted();

    if (this.follow) {
      this.lostTurns = manhattan(this.player, this.targetPos) > FOLLOW_RANGE ? this.lostTurns + 1 : 0;
      if (this.lostTurns >= 2) return this.finish('fail');
      if (this.targetIndex >= this.targetPath.length - 1) return this.finish(this.spots === 0 ? 'success' : 'partial');
    }
    if (this.turns >= this.maxTurns) this.finish('fail');
  }

  private finish(result: MiniGameOutcome['result']) {
    const score = result === 'fail' ? 10 : Math.max(0, 100 - this.spots * 30 - Math.floor((this.turns / this.maxTurns) * 30));
    this.outcome = { result, score };
  }

  resize(width: number, height: number) {
    const cell = Math.floor(Math.min((width - 24) / this.cols, (height - 96) / this.rows));
    this.layout = { cell, gx: (width - cell * this.cols) / 2, gy: 64 };
  }

  update(dt: number) {
    this.flash = Math.max(0, this.flash - dt * 2);
  }

  pointerDown(x: number, y: number) {
    const { gx, gy, cell } = this.layout;
    const c = Math.floor((x - gx) / cell);
    const r = Math.floor((y - gy) / cell);
    const dc = c - this.player[0];
    const dr = r - this.player[1];
    if (dc === 0 && dr === 0) return this.move(0, 0);
    // Uzaktaki kareye dokunulduysa o yöne bir adım.
    if (Math.abs(dc) >= Math.abs(dr)) this.move(Math.sign(dc), 0);
    else this.move(0, Math.sign(dr));
  }

  render(ctx: CanvasRenderingContext2D, w: number, h: number) {
    const { gx, gy, cell } = this.layout;
    ctx.fillStyle = colors.bg;
    ctx.fillRect(0, 0, w, h);
    const vision = this.visionCells();
    const at = (c: number, r: number) => [gx + c * cell, gy + r * cell] as const;

    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const [x, y] = at(c, r);
        if (this.walls.has(key([c, r]))) {
          ctx.fillStyle = (c + r) % 2 ? '#2a3550' : '#3a2a2a';
          roundRect(ctx, x + 2, y + 2, cell - 4, cell - 4, 4);
          ctx.fill();
          ctx.strokeStyle = 'rgba(0,0,0,0.35)';
          for (let i = 1; i < 3; i++) {
            ctx.beginPath();
            ctx.moveTo(x + (cell * i) / 3, y + 5);
            ctx.lineTo(x + (cell * i) / 3, y + cell - 5);
            ctx.stroke();
          }
        } else {
          ctx.fillStyle = vision.has(key([c, r])) ? 'rgba(229,72,77,0.28)' : '#111726';
          ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
        }
      }
    }

    // Hedef kare
    if (!this.follow) {
      const [x, y] = at(...this.goal);
      ctx.strokeStyle = colors.accent;
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 4, y + 4, cell - 8, cell - 8);
    } else {
      const end = this.targetPath[this.targetPath.length - 1];
      const [x, y] = at(...end);
      ctx.strokeStyle = 'rgba(242,153,74,0.4)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 6, y + 6, cell - 12, cell - 12);
    }

    // Devriyeler
    for (const g of this.guards) {
      const [x, y] = at(...this.guardPos(g));
      const f = this.guardFacing(g);
      ctx.fillStyle = colors.danger;
      ctx.beginPath();
      ctx.arc(x + cell / 2, y + cell / 2, cell * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(x + cell / 2 + f[0] * cell * 0.18, y + cell / 2 + f[1] * cell * 0.18, cell * 0.08, 0, Math.PI * 2);
      ctx.fill();
    }

    // Takip hedefi
    if (this.follow) {
      const [x, y] = at(...this.targetPos);
      ctx.fillStyle = colors.accent;
      ctx.beginPath();
      ctx.arc(x + cell / 2, y + cell / 2, cell * 0.3, 0, Math.PI * 2);
      ctx.fill();
      if (this.lookBackWarning || this.lookBack) {
        ctx.fillStyle = this.lookBack ? colors.danger : colors.accent;
        ctx.font = font(cell * 0.6, 700, TITLE_FONT);
        ctx.textAlign = 'center';
        ctx.fillText('!', x + cell / 2, y - 2);
      }
      // Menzil göstergesi
      const far = manhattan(this.player, this.targetPos) > FOLLOW_RANGE;
      ctx.strokeStyle = far ? colors.danger : 'rgba(242,153,74,0.25)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(gx + (this.player[0] + 0.5) * cell, gy + (this.player[1] + 0.5) * cell);
      ctx.lineTo(x + cell / 2, y + cell / 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Oyuncu
    const [px, py] = at(...this.player);
    ctx.fillStyle = colors.text;
    ctx.beginPath();
    ctx.arc(px + cell / 2, py + cell / 2, cell * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(230,232,238,0.25)';
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 2, py + 2, cell - 4, cell - 4);

    if (this.flash > 0) {
      ctx.fillStyle = `rgba(229,72,77,${this.flash * 0.35})`;
      ctx.fillRect(0, 0, w, h);
    }

    // Üst bilgi
    ctx.textAlign = 'left';
    ctx.font = font(14);
    ctx.fillStyle = this.spots ? colors.danger : colors.textDim;
    ctx.fillText(`Görüldün ${this.spots}/${MAX_SPOTS - 1}`, 16, 36);
    ctx.textAlign = 'right';
    ctx.fillStyle = colors.textDim;
    ctx.fillText(`${Math.max(0, this.maxTurns - this.turns)} hamle`, w - 16, 36);
    if (this.follow && this.lostTurns > 0) {
      ctx.textAlign = 'center';
      ctx.fillStyle = colors.danger;
      ctx.fillText('Gözden kaybediyorsun!', w / 2, 36);
    }
  }
}
