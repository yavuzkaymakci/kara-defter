import { haptic } from '../../platform/haptics';
import { colors } from '../../theme/colors';
import type { MiniGame, MiniGameConfig, MiniGameOutcome } from '../core/types';
import { angleDiff, drawTimeBar, font, normAngle, TAU, TITLE_FONT } from '../core/util';

/**
 * Kilit Açma: dairesel kilitte dönen gösterge turuncu bölgedeyken dokun, pimi oturt.
 * params.dark: ekran karanlık; yalnızca göstergenin ucundaki fener ışığı görünür (Bölüm 6).
 * params.pins: pim sayısını elle belirler (3–5).
 */
export class LockpickGame implements MiniGame {
  outcome: MiniGameOutcome | null = null;

  readonly pins: number;
  readonly maxMisses = 4;
  readonly timeLimit: number;
  readonly dark: boolean;

  pinsSet = 0;
  misses = 0;
  elapsed = 0;
  angle = -Math.PI / 2;
  direction = 1;
  zoneCenter = 0;
  zoneHalf: number;
  speed: number;

  private flash = 0;
  private flashColor: string = colors.accent;
  private cx = 0;
  private cy = 0;
  private radius = 100;
  private width = 0;

  constructor(private readonly config: MiniGameConfig) {
    const d = config.difficulty;
    const params = config.params ?? {};
    this.dark = params.dark === true;
    this.pins = typeof params.pins === 'number' ? params.pins : Math.min(5, 2 + Math.ceil(d / 2));
    this.timeLimit = this.dark ? 26 : 32;
    this.zoneHalf = Math.max(0.17, 0.44 - 0.05 * d);
    this.speed = 1.7 + 0.32 * d;
    this.placeZone();
  }

  /** Yeni bölge, göstergeden en az 100° uzakta. */
  private placeZone() {
    for (let i = 0; i < 20; i++) {
      const z = this.config.rand() * TAU;
      if (Math.abs(angleDiff(z, this.angle)) > 1.75) {
        this.zoneCenter = z;
        return;
      }
    }
    this.zoneCenter = normAngle(this.angle + Math.PI);
  }

  get inZone(): boolean {
    return Math.abs(angleDiff(this.angle, this.zoneCenter)) <= this.zoneHalf;
  }

  resize(width: number, height: number) {
    this.width = width;
    this.cx = width / 2;
    this.cy = height * 0.46;
    this.radius = Math.min(width, height) * 0.34;
  }

  update(dt: number) {
    if (this.outcome) return;
    this.elapsed += dt;
    this.angle = normAngle(this.angle + this.direction * this.speed * dt);
    this.flash = Math.max(0, this.flash - dt * 3);
    if (this.elapsed >= this.timeLimit) this.finish(false);
  }

  pointerDown() {
    if (this.outcome) return;
    if (this.inZone) {
      this.pinsSet++;
      this.flashColor = colors.accent;
      this.flash = 1;
      haptic('light');
      if (this.pinsSet >= this.pins) return this.finish(true);
      this.direction *= -1;
      this.speed += 0.18;
      this.zoneHalf = Math.max(0.15, this.zoneHalf - 0.02);
      this.placeZone();
    } else {
      this.misses++;
      this.flashColor = colors.danger;
      this.flash = 1;
      haptic('warning');
      if (this.misses >= this.maxMisses) this.finish(false);
    }
  }

  private finish(opened: boolean) {
    const timeFactor = 1 - this.elapsed / this.timeLimit;
    const score = Math.round(Math.max(0, Math.min(100, (opened ? 70 : 20 * (this.pinsSet / this.pins)) + timeFactor * 30 - this.misses * 10)));
    const result = !opened ? 'fail' : this.misses <= 1 ? 'success' : 'partial';
    this.outcome = { result, score };
  }

  render(ctx: CanvasRenderingContext2D, w: number, h: number) {
    const { cx, cy, radius: R } = this;
    ctx.fillStyle = colors.bg;
    ctx.fillRect(0, 0, w, h);

    // Kilit gövdesi
    ctx.fillStyle = '#1a2133';
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.18, 0, TAU);
    ctx.fill();
    ctx.lineWidth = R * 0.16;
    ctx.strokeStyle = '#0d1220';
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, TAU);
    ctx.stroke();

    // Hedef bölge
    ctx.strokeStyle = colors.accent;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, R, this.zoneCenter - this.zoneHalf, this.zoneCenter + this.zoneHalf);
    ctx.stroke();

    // Gösterge
    const tipX = cx + Math.cos(this.angle) * R;
    const tipY = cy + Math.sin(this.angle) * R;
    ctx.lineWidth = 5;
    ctx.strokeStyle = this.inZone ? colors.accent : colors.text;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();
    ctx.fillStyle = '#0d1220';
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.18, 0, TAU);
    ctx.fill();
    ctx.fillStyle = colors.textDim;
    ctx.fillRect(cx - 4, cy - R * 0.1, 8, R * 0.2);

    // Geri bildirim halkası
    if (this.flash > 0) {
      ctx.globalAlpha = this.flash * 0.6;
      ctx.strokeStyle = this.flashColor;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(cx, cy, R * (1.25 + (1 - this.flash) * 0.2), 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Karanlık: yalnızca fener ışığı
    if (this.dark) {
      const flicker = 0.92 + Math.sin(this.elapsed * 23) * 0.04 + Math.sin(this.elapsed * 7.3) * 0.04;
      const lr = R * 0.62 * flicker;
      const g = ctx.createRadialGradient(tipX, tipY, lr * 0.25, tipX, tipY, lr);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(0,0,0,0.97)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // Işık dairesinin dışı tamamen karanlık
      ctx.fillStyle = 'rgba(0,0,0,0.97)';
      ctx.beginPath();
      ctx.rect(0, 0, w, h);
      ctx.arc(tipX, tipY, lr, 0, TAU, true);
      ctx.fill();
    }

    // Pimler
    const pinY = cy + R * 1.55;
    const gap = 30;
    const startX = cx - ((this.pins - 1) * gap) / 2;
    for (let i = 0; i < this.pins; i++) {
      ctx.fillStyle = i < this.pinsSet ? colors.accent : 'rgba(138,147,166,0.35)';
      ctx.fillRect(startX + i * gap - 5, pinY - 14, 10, 28);
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = colors.textDim;
    ctx.font = font(13);
    ctx.fillText(`Hata ${this.misses}/${this.maxMisses - 1}`, cx, pinY + 44);
    ctx.font = font(22, 700, TITLE_FONT);
    ctx.fillStyle = colors.text;
    ctx.fillText(`${Math.max(0, Math.ceil(this.timeLimit - this.elapsed))}`, cx, 44);

    drawTimeBar(ctx, this.width, 1 - this.elapsed / this.timeLimit, colors.accent, colors.danger);
  }
}
