// Hikaye arka planları (saf veri). Düğümlerdeki `background` alanı bu anahtarlardan biri olmalı;
// doğrulayıcı bilinmeyen anahtarı hata sayar. Çizim: src/components/StoryBackground.tsx.

export type PropKind =
  | 'none'
  | 'window'
  | 'door'
  | 'desk'
  | 'roof'
  | 'lamp'
  | 'shutter'
  | 'crane'
  | 'containers'
  | 'table'
  | 'elevator'
  | 'ferry'
  | 'radio'
  | 'hospital'
  | 'skyline';

export interface BackgroundDef {
  /** CSS gradyanı (yukarıdan aşağı). */
  gradient: string;
  /** Sodyum lambası ya da ekran gibi bir ışık kaynağı: konum (%), renk. */
  glow?: { x: number; y: number; color: string };
  prop: PropKind;
  rain?: boolean;
}

const night = 'linear-gradient(180deg, #05070d 0%, #0b0f1a 55%, #151b2b 100%)';
const warmNight = 'linear-gradient(180deg, #07090f 0%, #0f1220 50%, #2a1d1c 100%)';
const amber = 'rgba(242, 153, 74, 0.35)';

export const BACKGROUNDS = {
  black: { gradient: 'linear-gradient(180deg, #030409 0%, #0b0f1a 100%)', prop: 'none' },
  home_morning: {
    gradient: 'linear-gradient(180deg, #2b3446 0%, #1d2433 45%, #121725 100%)',
    glow: { x: 50, y: 30, color: 'rgba(170, 190, 220, 0.25)' },
    prop: 'window',
  },
  home_night: { gradient: night, glow: { x: 50, y: 30, color: amber }, prop: 'window', rain: true },
  doorway: { gradient: 'linear-gradient(180deg, #141824 0%, #0d111c 60%, #0b0f1a 100%)', glow: { x: 50, y: 15, color: 'rgba(230, 232, 238, 0.12)' }, prop: 'door' },
  kerem_room: { gradient: night, glow: { x: 30, y: 45, color: amber }, prop: 'desk' },
  rooftop: { gradient: 'linear-gradient(180deg, #03050a 0%, #0a0f1d 60%, #1c1a26 100%)', glow: { x: 50, y: 70, color: 'rgba(242, 153, 74, 0.18)' }, prop: 'roof', rain: true },
  radio_night: { gradient: night, glow: { x: 50, y: 48, color: 'rgba(242, 153, 74, 0.45)' }, prop: 'radio' },
  street_night: { gradient: warmNight, glow: { x: 70, y: 22, color: amber }, prop: 'lamp', rain: true },
  neighborhood_day: { gradient: 'linear-gradient(180deg, #3a4253 0%, #262d3c 55%, #161b29 100%)', prop: 'skyline' },
  shop_closed: { gradient: warmNight, glow: { x: 50, y: 10, color: 'rgba(242, 153, 74, 0.2)' }, prop: 'shutter' },
  port_day: { gradient: 'linear-gradient(180deg, #4a5466 0%, #2c3444 55%, #1a2030 100%)', prop: 'crane' },
  port_night: { gradient: warmNight, glow: { x: 75, y: 30, color: amber }, prop: 'crane', rain: true },
  containers: { gradient: night, glow: { x: 20, y: 20, color: 'rgba(242, 153, 74, 0.22)' }, prop: 'containers' },
  gambling_den: { gradient: 'linear-gradient(180deg, #0a0806 0%, #1a120c 55%, #0b0f1a 100%)', glow: { x: 50, y: 35, color: 'rgba(242, 153, 74, 0.4)' }, prop: 'table' },
  blackout: { gradient: 'linear-gradient(180deg, #000 0%, #04050a 100%)', prop: 'none' },
  elevator: { gradient: 'linear-gradient(180deg, #1d222e 0%, #12161f 100%)', glow: { x: 50, y: 5, color: 'rgba(230, 232, 238, 0.18)' }, prop: 'elevator' },
  ferry_fog: { gradient: 'linear-gradient(180deg, #2a3140 0%, #1c2230 50%, #0f1420 100%)', glow: { x: 40, y: 40, color: 'rgba(200, 210, 230, 0.15)' }, prop: 'ferry' },
  hospital: { gradient: 'linear-gradient(180deg, #2a3236 0%, #1a2024 60%, #0f1418 100%)', glow: { x: 50, y: 10, color: 'rgba(200, 240, 230, 0.15)' }, prop: 'hospital' },
  plaza: { gradient: 'linear-gradient(180deg, #1a2235 0%, #111727 60%, #0b0f1a 100%)', prop: 'skyline' },
} satisfies Record<string, BackgroundDef>;

export type BackgroundKey = keyof typeof BACKGROUNDS;
export const BACKGROUND_KEYS = Object.keys(BACKGROUNDS) as BackgroundKey[];
export const DEFAULT_BACKGROUND: BackgroundKey = 'black';

export function getBackground(key: string | undefined): BackgroundDef {
  return (key && (BACKGROUNDS as Record<string, BackgroundDef>)[key]) || BACKGROUNDS[DEFAULT_BACKGROUND];
}
