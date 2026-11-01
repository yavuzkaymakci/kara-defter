import { haptic } from '../../platform/haptics';
import { colors } from '../../theme/colors';
import type { MiniGame, MiniGameConfig, MiniGameOutcome } from '../core/types';
import { clamp, font, roundRect, TAU, TITLE_FONT } from '../core/util';

export type RoundGrade = 'good' | 'ok' | 'bad';

export const ROUNDS = 3;

const REACTIONS: Record<RoundGrade, string[]> = {
  good: ['Hm. Dinliyorum.', 'Bu konuşulur.', 'Gözleri parlıyor.'],
  ok: ['Kararsız.', 'Omuz silkiyor.', '"Belki."'],
  bad: ['Gülüyor. İyi değil.', '"Vaktimi harcıyorsun."', 'Kartlarını topluyor.'],
};

/**
 * Pazarlık / Blöf: karşı tarafın "ilgi"si dalgalanır, "sabır"ı tükenir.
 * İlgi yeşil bölgedeyken TEKLİF ET'e bas. 3 tur.
 */
export class NegotiationGame implements MiniGame {
  outcome: MiniGameOutcome | null = null;

  round = 0;
  grades: RoundGrade[] = [];
  patience = 100;
  interest = 50;
  /** İlginin "iyi" sayıldığı eşik. */
  readonly goodAt: number;
  readonly okAt = 45;

  private t = 0;
  private phase: number;
  private freq: number;
  private drain: number;
  private pause = 0;
  private reaction = '';
  private pressed = false;
  private button = { x: 0, y: 0, w: 0, h: 0 };

  constructor(private readonly config: MiniGameConfig) {
    const d = config.difficulty;
    this.goodAt = 66 + 3 * d;
    this.freq = 0.55 + 0.12 * d;
    this.drain = 7 + 2.2 * d;
    this.phase = config.rand() * TAU;
  }

  resize(width: number, height: number) {
    const w = Math.min(width - 48, 320);
    this.button = { x: (width - w) / 2, y: height - 110, w, h: 64 };
  }

  /** İlgi: iki sinüsün toplamı + küçük bir titreme. Blöf anlarında kısa sahte sıçramalar olur. */
  private computeInterest() {
    const a = Math.sin(this.t * this.freq * TAU + this.phase);
    const b = Math.sin(this.t * this.freq * 2.7 + this.phase * 1.7) * 0.35;
    const jitter = Math.sin(this.t * 17) * 0.05;
    return clamp(50 + 45 * (a * 0.75 + b + jitter), 0, 100);
  }

  grade(interest: number): RoundGrade {
    return interest >= this.goodAt ? 'good' : interest >= this.okAt ? 'ok' : 'bad';
  }

  update(dt: number) {
    if (this.outcome) return;
    if (this.pause > 0) {
      this.pause -= dt;
      if (this.pause <= 0) this.nextRound();
      return;
    }
    this.t += dt;
    this.interest = this.computeInterest();
    this.patience = Math.max(0, this.patience - this.drain * dt);
    if (this.patience <= 0) this.endRound('bad');
  }

  offer() {
    if (this.outcome || this.pause > 0) return;
    const g = this.grade(this.interest);
    haptic(g === 'good' ? 'light' : g === 'bad' ? 'warning' : 'tick');
    this.endRound(g);
  }

  private endRound(g: RoundGrade) {
    this.grades.push(g);
    const list = REACTIONS[g];
    this.reaction = list[Math.floor(this.config.rand() * list.length)];
    this.pause = 1.2;
    if (this.grades.length >= ROUNDS) this.pause = 0.9;
  }

  private nextRound() {
    if (this.grades.length >= ROUNDS) return this.finish();
    this.round++;
    this.patience = 100 - this.round * 8;
    this.reaction = '';
    this.phase = this.config.rand() * TAU;
    this.freq *= 1.12;
  }

  private finish() {
    const good = this.grades.filter((g) => g === 'good').length;
    const bad = this.grades.filter((g) => g === 'bad').length;
    const score = Math.min(100, good * 34 + this.grades.filter((g) => g === 'ok').length * 15);
    const result = good >= 2 && bad === 0 ? 'success' : bad >= 2 ? 'fail' : 'partial';
    this.outcome = { result, score };
  }

  pointerDown(x: number, y: number) {
    const b = this.button;
    if (x >= b.x && x <= b.x + b.w && y >= b.y - 10 && y <= b.y + b.h + 10) {
      this.pressed = true;
      this.offer();
    }
  }

  pointerUp() {
    this.pressed = false;
  }

  private bar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, label: string, value: number, color: string, zoneFrom?: number) {
    ctx.fillStyle = colors.textDim;
    ctx.font = font(12, 600, TITLE_FONT);
    ctx.textAlign = 'left';
    ctx.fillText(label.toUpperCase(), x, y - 8);
    ctx.fillStyle = 'rgba(138,147,166,0.18)';
    roundRect(ctx, x, y, w, 18, 9);
    ctx.fill();
    if (zoneFrom !== undefined) {
      ctx.fillStyle = 'rgba(80,200,120,0.25)';
      ctx.fillRect(x + (w * zoneFrom) / 100, y, (w * (100 - zoneFrom)) / 100, 18);
      ctx.fillStyle = 'rgba(242,153,74,0.12)';
      ctx.fillRect(x + (w * this.okAt) / 100, y, (w * (zoneFrom - this.okAt)) / 100, 18);
    }
    ctx.fillStyle = color;
    roundRect(ctx, x, y, Math.max(18, (w * value) / 100), 18, 9);
    ctx.fill();
  }

  render(ctx: CanvasRenderingContext2D, w: number, h: number) {
    ctx.fillStyle = '#0d0a08';
    ctx.fillRect(0, 0, w, h);
    const lamp = ctx.createRadialGradient(w / 2, h * 0.2, 0, w / 2, h * 0.2, h * 0.6);
    lamp.addColorStop(0, 'rgba(242,153,74,0.25)');
    lamp.addColorStop(1, 'rgba(242,153,74,0)');
    ctx.fillStyle = lamp;
    ctx.fillRect(0, 0, w, h);

    // Karşı taraf: masanın ardındaki silüet
    const cx = w / 2;
    const top = h * 0.14;
    ctx.fillStyle = '#05060a';
    ctx.beginPath();
    ctx.arc(cx, top + 40, 34, 0, TAU);
    ctx.fill();
    roundRect(ctx, cx - 70, top + 80, 140, 90, 40);
    ctx.fill();
    // Göz parıltısı ilgiye göre
    ctx.fillStyle = `rgba(242,153,74,${0.2 + (this.interest / 100) * 0.8})`;
    ctx.fillRect(cx - 14, top + 36, 8, 3);
    ctx.fillRect(cx + 6, top + 36, 8, 3);
    ctx.fillStyle = '#1a120c';
    ctx.fillRect(0, top + 160, w, 18);

    const bx = 28;
    const bw = w - 56;
    const by = top + 220;
    this.bar(ctx, bx, by, bw, 'İlgi', this.interest, this.interest >= this.goodAt ? '#50c878' : this.interest >= this.okAt ? colors.accent : colors.textDim, this.goodAt);
    this.bar(ctx, bx, by + 62, bw, 'Sabır', this.patience, this.patience < 30 ? colors.danger : colors.text);

    // Turlar
    ctx.textAlign = 'center';
    for (let i = 0; i < ROUNDS; i++) {
      const g = this.grades[i];
      ctx.fillStyle = !g ? 'rgba(138,147,166,0.3)' : g === 'good' ? '#50c878' : g === 'ok' ? colors.accent : colors.danger;
      ctx.beginPath();
      ctx.arc(cx + (i - 1) * 28, by + 118, 8, 0, TAU);
      ctx.fill();
    }
    ctx.font = font(16, 400);
    ctx.fillStyle = colors.text;
    if (this.reaction) ctx.fillText(this.reaction, cx, by + 160);
    else {
      ctx.fillStyle = colors.textDim;
      ctx.fillText(`Tur ${this.round + 1}/${ROUNDS}`, cx, by + 160);
    }

    const b = this.button;
    ctx.fillStyle = this.pause > 0 ? 'rgba(242,153,74,0.3)' : colors.accent;
    roundRect(ctx, b.x, b.y + (this.pressed ? 2 : 0), b.w, b.h, 14);
    ctx.fill();
    ctx.fillStyle = colors.bg;
    ctx.font = font(20, 700, TITLE_FONT);
    ctx.fillText('TEKLİF ET', cx, b.y + b.h / 2 + 7 + (this.pressed ? 2 : 0));
  }
}
