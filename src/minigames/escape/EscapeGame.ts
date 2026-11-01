import { haptic } from '../../platform/haptics';
import { colors } from '../../theme/colors';
import type { MiniGame, MiniGameConfig, MiniGameOutcome } from '../core/types';
import { clamp, font, lerp, roundRect, TITLE_FONT } from '../core/util';

export const LANES = 3;
export const MAX_HITS = 3;

interface Obstacle {
  lane: number;
  /** 0 = ekranın üstü, 1 = oyuncunun hizası. */
  y: number;
  kind: 'barrel' | 'cart' | 'crate';
  hit: boolean;
}

/**
 * Kaçış: üç şeritli sokakta sağa/sola kaydırarak (ya da ekranın yarısına dokunarak) engellerden kaç.
 * Hedef mesafeye ulaş; 3 çarpışma = yakalandın.
 */
export class EscapeGame implements MiniGame {
  outcome: MiniGameOutcome | null = null;

  lane = 1;
  hits = 0;
  distance = 0;
  readonly goal: number;
  obstacles: Obstacle[] = [];

  private laneX = 1;
  private speed: number;
  private spawnTimer = 0.8;
  private invulnerable = 0;
  private scroll = 0;
  private downX: number | null = null;
  private downY = 0;
  private width = 0;

  constructor(private readonly config: MiniGameConfig) {
    const d = config.difficulty;
    this.speed = 0.55 + 0.08 * d; // ekran boyu / saniye
    this.goal = 34 + 2 * d; // saniye ölçeğinde mesafe
  }

  resize(width: number) {
    this.width = width;
  }

  moveLane(dir: -1 | 1) {
    const next = clamp(this.lane + dir, 0, LANES - 1);
    if (next !== this.lane) {
      this.lane = next;
      haptic('tick');
    }
  }

  private spawnRow() {
    const r = this.config.rand;
    const kinds: Obstacle['kind'][] = ['barrel', 'cart', 'crate'];
    const blocked = r() < 0.25 + 0.06 * this.config.difficulty ? 2 : 1;
    const lanes = [0, 1, 2].sort(() => r() - 0.5).slice(0, blocked);
    for (const lane of lanes) this.obstacles.push({ lane, y: -0.1, kind: kinds[Math.floor(r() * 3)], hit: false });
  }

  update(dt: number) {
    if (this.outcome) return;
    const progress = this.distance / this.goal;
    const v = this.speed * (1 + progress * 0.5) * (this.invulnerable > 0.6 ? 0.5 : 1);
    this.distance += dt * (v / this.speed);
    this.scroll = (this.scroll + v * dt) % 1;
    this.invulnerable = Math.max(0, this.invulnerable - dt);
    this.laneX = lerp(this.laneX, this.lane, Math.min(1, dt * 16));

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnRow();
      this.spawnTimer = Math.max(0.45, 1.05 - 0.08 * this.config.difficulty - progress * 0.3) + this.config.rand() * 0.3;
    }

    for (const o of this.obstacles) {
      o.y += v * dt;
      if (!o.hit && o.lane === this.lane && o.y > 0.8 && o.y < 0.9 && this.invulnerable <= 0) {
        o.hit = true;
        this.hits++;
        this.invulnerable = 1.1;
        haptic('heavy');
        if (this.hits >= MAX_HITS) {
          this.outcome = { result: 'fail', score: Math.round(clamp(progress, 0, 1) * 40) };
          return;
        }
      }
    }
    this.obstacles = this.obstacles.filter((o) => o.y < 1.2);

    if (this.distance >= this.goal) {
      this.outcome = { result: this.hits === 0 ? 'success' : 'partial', score: 100 - this.hits * 25 };
    }
  }

  pointerDown(x: number, y: number) {
    this.downX = x;
    this.downY = y;
  }

  pointerMove(x: number) {
    if (this.downX === null) return;
    const dx = x - this.downX;
    if (Math.abs(dx) > 28) {
      this.moveLane(dx > 0 ? 1 : -1);
      this.downX = x;
    }
  }

  pointerUp(x: number, y: number) {
    if (this.downX === null) return;
    const moved = Math.abs(x - this.downX) > 10 || Math.abs(y - this.downY) > 10;
    // Kaydırma değil de dokunma ise: ekranın hangi yarısına dokunulduysa o yöne.
    if (!moved) this.moveLane(x < this.width / 2 ? -1 : 1);
    this.downX = null;
  }

  render(ctx: CanvasRenderingContext2D, w: number, h: number) {
    const roadL = w * 0.08;
    const roadW = w * 0.84;
    const laneW = roadW / LANES;
    const playerY = h * 0.85;

    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#05070d');
    g.addColorStop(1, '#141a28');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#10141f';
    ctx.fillRect(roadL, 0, roadW, h);

    // Şerit çizgileri
    ctx.strokeStyle = 'rgba(138,147,166,0.25)';
    ctx.lineWidth = 3;
    ctx.setLineDash([h * 0.06, h * 0.06]);
    ctx.lineDashOffset = -this.scroll * h * 0.12 * 4;
    for (let i = 1; i < LANES; i++) {
      ctx.beginPath();
      ctx.moveTo(roadL + laneW * i, 0);
      ctx.lineTo(roadL + laneW * i, h);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Sokak lambaları
    for (let i = 0; i < 4; i++) {
      const ly = ((i / 4 + this.scroll) % 1) * h;
      const rg = ctx.createRadialGradient(roadL, ly, 0, roadL, ly, w * 0.35);
      rg.addColorStop(0, 'rgba(242,153,74,0.18)');
      rg.addColorStop(1, 'rgba(242,153,74,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(0, ly - w * 0.35, w * 0.5, w * 0.7);
    }

    // Engeller
    for (const o of this.obstacles) {
      const ox = roadL + laneW * (o.lane + 0.5);
      const oy = o.y * h;
      const size = laneW * 0.5;
      ctx.globalAlpha = o.hit ? 0.35 : 1;
      if (o.kind === 'barrel') {
        ctx.fillStyle = '#7a3b2e';
        roundRect(ctx, ox - size * 0.4, oy - size * 0.5, size * 0.8, size, 8);
        ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(ox - size * 0.4, oy - size * 0.15, size * 0.8, 4);
      } else if (o.kind === 'cart') {
        ctx.fillStyle = '#3a4a6b';
        roundRect(ctx, ox - size * 0.55, oy - size * 0.4, size * 1.1, size * 0.8, 6);
        ctx.fill();
      } else {
        ctx.fillStyle = '#8a6a2a';
        ctx.fillRect(ox - size * 0.45, oy - size * 0.45, size * 0.9, size * 0.9);
        ctx.strokeStyle = 'rgba(0,0,0,0.4)';
        ctx.strokeRect(ox - size * 0.45, oy - size * 0.45, size * 0.9, size * 0.9);
      }
      ctx.globalAlpha = 1;
    }

    // Oyuncu
    const px = roadL + laneW * (this.laneX + 0.5);
    const blink = this.invulnerable > 0 && Math.floor(this.invulnerable * 10) % 2 === 0;
    if (!blink) {
      ctx.fillStyle = colors.text;
      ctx.beginPath();
      ctx.arc(px, playerY - 26, 10, 0, Math.PI * 2);
      ctx.fill();
      roundRect(ctx, px - 13, playerY - 14, 26, 34, 10);
      ctx.fill();
    }
    // Arkadan gelen takipçilerin gölgesi (çarpıştıkça yaklaşır)
    const chase = this.hits / MAX_HITS;
    const cg = ctx.createLinearGradient(0, h, 0, h * (0.92 - chase * 0.12));
    cg.addColorStop(0, 'rgba(229,72,77,0.55)');
    cg.addColorStop(1, 'rgba(229,72,77,0)');
    ctx.fillStyle = cg;
    ctx.fillRect(0, h * (0.8 - chase * 0.12), w, h);

    // İlerleme
    const p = clamp(this.distance / this.goal, 0, 1);
    ctx.fillStyle = 'rgba(138,147,166,0.2)';
    ctx.fillRect(16, 8, w - 32, 5);
    ctx.fillStyle = colors.accent;
    ctx.fillRect(16, 8, (w - 32) * p, 5);
    ctx.textAlign = 'left';
    ctx.font = font(20, 700, TITLE_FONT);
    ctx.fillStyle = colors.text;
    ctx.fillText(`${Math.round(p * 100)}%`, 16, 44);
    ctx.textAlign = 'right';
    ctx.font = font(14);
    ctx.fillStyle = this.hits ? colors.danger : colors.textDim;
    ctx.fillText(`${'●'.repeat(this.hits)}${'○'.repeat(MAX_HITS - this.hits)}`, w - 16, 42);
  }
}
