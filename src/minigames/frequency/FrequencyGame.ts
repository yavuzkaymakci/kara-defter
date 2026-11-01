import { haptic } from '../../platform/haptics';
import { colors } from '../../theme/colors';
import type { MiniGame, MiniGameConfig, MiniGameOutcome } from '../core/types';
import { angleDiff, clamp, font, roundRect, TAU, TITLE_FONT } from '../core/util';

export const FREQ_MIN = 87.5;
export const FREQ_MAX = 108;
/** Kadranın bir tam turu kaç MHz. */
export const MHZ_PER_TURN = 5;
export const HOLD_SECONDS = 2.5;

/**
 * Frekans Yakalama: kadranı parmakla çevir, parazitin içinden sinyali bul ve 2,5 saniye tut.
 * Zorluk arttıkça tolerans daralır ve sinyal yavaşça kayar.
 */
export class FrequencyGame implements MiniGame {
  outcome: MiniGameOutcome | null = null;

  freq: number;
  target: number;
  hold = 0;
  elapsed = 0;
  readonly timeLimit: number;
  readonly tolerance: number;

  private baseTarget: number;
  private drift: number;
  private knobAngle = 0;
  private dragAngle: number | null = null;
  private lastTick = 0;
  private knob = { x: 0, y: 0, r: 80 };
  private noiseSeed = 0;

  constructor(config: MiniGameConfig) {
    const d = config.difficulty;
    const r = config.rand;
    this.timeLimit = 48 - 3 * d;
    this.tolerance = 0.2 - 0.025 * d;
    this.drift = 0.05 * (d - 1);
    this.freq = FREQ_MIN + r() * (FREQ_MAX - FREQ_MIN);
    let t = this.freq;
    while (Math.abs(t - this.freq) < 5) t = FREQ_MIN + 1 + r() * (FREQ_MAX - FREQ_MIN - 2);
    this.baseTarget = t;
    this.target = t;
  }

  /** 0–1 sinyal gücü. */
  get signal(): number {
    const diff = (this.freq - this.target) / 0.7;
    return Math.exp(-diff * diff);
  }

  get locked(): boolean {
    return Math.abs(this.freq - this.target) <= this.tolerance;
  }

  tune(deltaMhz: number) {
    this.freq = clamp(this.freq + deltaMhz, FREQ_MIN, FREQ_MAX);
    if (Math.abs(this.freq - this.lastTick) >= 0.2) {
      this.lastTick = this.freq;
      if (this.signal > 0.3) haptic('tick');
    }
  }

  resize(width: number, height: number) {
    const r = Math.min(width * 0.32, height * 0.18);
    this.knob = { x: width / 2, y: height - r - 48, r };
  }

  update(dt: number) {
    if (this.outcome) return;
    this.elapsed += dt;
    this.noiseSeed += dt;
    this.target = this.baseTarget + Math.sin(this.elapsed * 0.6) * this.drift;
    if (this.locked) {
      this.hold += dt / HOLD_SECONDS;
      if (this.hold >= 1) {
        const fast = this.elapsed <= this.timeLimit * 0.5;
        haptic('heavy');
        this.outcome = { result: fast ? 'success' : 'partial', score: Math.round(100 - (this.elapsed / this.timeLimit) * 60) };
        return;
      }
    } else {
      this.hold = Math.max(0, this.hold - dt * 0.6);
    }
    if (this.elapsed >= this.timeLimit) this.outcome = { result: 'fail', score: Math.round(this.signal * 30) };
  }

  private angleAt(x: number, y: number) {
    return Math.atan2(y - this.knob.y, x - this.knob.x);
  }

  pointerDown(x: number, y: number) {
    this.dragAngle = this.angleAt(x, y);
  }

  pointerMove(x: number, y: number) {
    if (this.dragAngle === null) return;
    const a = this.angleAt(x, y);
    const d = angleDiff(a, this.dragAngle);
    this.dragAngle = a;
    this.knobAngle += d;
    this.tune((d / TAU) * MHZ_PER_TURN);
  }

  pointerUp() {
    this.dragAngle = null;
  }

  render(ctx: CanvasRenderingContext2D, w: number, h: number) {
    ctx.fillStyle = colors.bg;
    ctx.fillRect(0, 0, w, h);
    const sig = this.signal;

    // Radyo ekranı
    const px = 20;
    const pw = w - 40;
    const py = 56;
    const ph = Math.min(200, h * 0.3);
    ctx.fillStyle = '#1b1208';
    roundRect(ctx, px, py, pw, ph, 14);
    ctx.fill();

    // Parazit: sinyal güçlendikçe azalır
    const noise = 1 - sig;
    ctx.save();
    roundRect(ctx, px, py, pw, ph, 14);
    ctx.clip();
    const lines = Math.floor(60 * noise) + 4;
    for (let i = 0; i < lines; i++) {
      const ny = py + ((Math.sin(this.noiseSeed * 37 + i * 12.9898) * 43758.5453) % 1 + 1) % 1 * ph;
      const nw = 20 + ((i * 97) % 120);
      const nx = px + ((Math.sin(this.noiseSeed * 53 + i * 78.233) * 12345.678) % 1 + 1) % 1 * pw;
      ctx.fillStyle = `rgba(242,153,74,${0.08 + noise * 0.25})`;
      ctx.fillRect(nx, ny, nw, 1.5);
    }
    // Ölçek ve iğne
    const scaleY = py + ph - 36;
    ctx.strokeStyle = 'rgba(242,153,74,0.5)';
    ctx.lineWidth = 1;
    for (let f = 88; f <= 108; f += 1) {
      const x = px + 16 + ((f - FREQ_MIN) / (FREQ_MAX - FREQ_MIN)) * (pw - 32);
      ctx.beginPath();
      ctx.moveTo(x, scaleY);
      ctx.lineTo(x, scaleY - (f % 4 === 0 ? 14 : 7));
      ctx.stroke();
    }
    const nx = px + 16 + ((this.freq - FREQ_MIN) / (FREQ_MAX - FREQ_MIN)) * (pw - 32);
    ctx.strokeStyle = colors.danger;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(nx, scaleY + 10);
    ctx.lineTo(nx, scaleY - 30);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = colors.accent;
    ctx.textAlign = 'center';
    ctx.font = font(40, 700, TITLE_FONT);
    ctx.fillText(`FM ${this.freq.toFixed(1)}`, w / 2, py + 64);

    // Sinyal çubukları
    const bars = 10;
    const barW = (pw - 60) / bars;
    for (let i = 0; i < bars; i++) {
      ctx.fillStyle = i / bars < sig ? (this.locked ? '#50c878' : colors.accent) : 'rgba(138,147,166,0.2)';
      const bh = 8 + i * 3;
      ctx.fillRect(px + 30 + i * barW, py + ph + 46 - bh, barW - 4, bh);
    }
    ctx.fillStyle = colors.textDim;
    ctx.font = font(12);
    ctx.fillText(this.locked ? 'Sinyal yakalandı, tut…' : sig > 0.5 ? 'Yaklaşıyorsun' : 'Parazit', w / 2, py + ph + 68);

    // Tutma halkası + kadran
    const { x: kx, y: ky, r } = this.knob;
    ctx.strokeStyle = 'rgba(138,147,166,0.2)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(kx, ky, r + 16, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = '#50c878';
    ctx.beginPath();
    ctx.arc(kx, ky, r + 16, -Math.PI / 2, -Math.PI / 2 + TAU * this.hold);
    ctx.stroke();

    const kg = ctx.createRadialGradient(kx - r * 0.3, ky - r * 0.3, r * 0.1, kx, ky, r);
    kg.addColorStop(0, '#2a3247');
    kg.addColorStop(1, '#121725');
    ctx.fillStyle = kg;
    ctx.beginPath();
    ctx.arc(kx, ky, r, 0, TAU);
    ctx.fill();
    for (let i = 0; i < 24; i++) {
      const a = this.knobAngle + (i / 24) * TAU;
      ctx.strokeStyle = 'rgba(230,232,238,0.15)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(kx + Math.cos(a) * r * 0.78, ky + Math.sin(a) * r * 0.78);
      ctx.lineTo(kx + Math.cos(a) * r * 0.95, ky + Math.sin(a) * r * 0.95);
      ctx.stroke();
    }
    ctx.fillStyle = colors.accent;
    ctx.beginPath();
    ctx.arc(kx + Math.cos(this.knobAngle - Math.PI / 2) * r * 0.6, ky + Math.sin(this.knobAngle - Math.PI / 2) * r * 0.6, 7, 0, TAU);
    ctx.fill();

    // Süre
    const left = 1 - this.elapsed / this.timeLimit;
    ctx.fillStyle = 'rgba(138,147,166,0.2)';
    ctx.fillRect(16, 8, w - 32, 5);
    ctx.fillStyle = left < 0.25 ? colors.danger : colors.accent;
    ctx.fillRect(16, 8, (w - 32) * clamp(left, 0, 1), 5);
    ctx.font = font(13);
    ctx.fillStyle = colors.textDim;
    ctx.fillText('Kadranı çevir', w / 2, ky + r + 38);
  }
}
