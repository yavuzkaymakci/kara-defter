import type { MiniGameResult, MiniGameType } from '../../engine/types';

export interface MiniGameOutcome {
  result: MiniGameResult;
  /** 0–100 */
  score: number;
}

/**
 * Bir mini oyun: kendi durumunu tutan, React'tan bağımsız bir sınıf.
 * MiniGameCanvas her karede update + render çağırır ve dokunmaları iletir.
 * Koordinatlar CSS pikseli cinsindendir (canvas devicePixelRatio ile ölçeklenmiştir).
 */
export interface MiniGame {
  /** Boyut değişince (ilk açılış dahil) çağrılır. */
  resize(width: number, height: number): void;
  /** dt saniye cinsinden (en fazla 0.05). */
  update(dt: number): void;
  render(ctx: CanvasRenderingContext2D, width: number, height: number): void;
  pointerDown?(x: number, y: number): void;
  pointerMove?(x: number, y: number): void;
  pointerUp?(x: number, y: number): void;
  /** Oyun bitince dolar; MiniGameCanvas bunu görünce oyunu durdurur. */
  outcome: MiniGameOutcome | null;
}

export interface MiniGameConfig {
  difficulty: 1 | 2 | 3 | 4 | 5;
  params?: Record<string, unknown>;
  rand: () => number;
}

export interface MiniGameDefinition {
  type: MiniGameType;
  title: string;
  /** Tek cümlelik kural (6. bölüm ortak kurallar). */
  rule: (params?: Record<string, unknown>) => string;
  create: (config: MiniGameConfig) => MiniGame;
}
