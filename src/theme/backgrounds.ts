// Hikaye arka plan anahtarları (saf veri). Düğümlerdeki `background` alanı bu anahtarlardan biri olmalı;
// doğrulayıcı bilinmeyen anahtarı hata sayar. Çizimler: src/art/Location.tsx (13.3).

export const BACKGROUND_KEYS = [
  'black',
  'home_morning',
  'home_night',
  'doorway',
  'kerem_room',
  'rooftop',
  'radio_night',
  'street_night',
  'neighborhood_day',
  'shop_closed',
  'port_day',
  'port_night',
  'containers',
  'gambling_den',
  'blackout',
  'elevator',
  'ferry_fog',
  'hospital',
  'plaza',
] as const;

export type BackgroundKey = (typeof BACKGROUND_KEYS)[number];
export const DEFAULT_BACKGROUND: BackgroundKey = 'black';

export function toBackgroundKey(key: string | undefined): BackgroundKey {
  return key && (BACKGROUND_KEYS as readonly string[]).includes(key) ? (key as BackgroundKey) : DEFAULT_BACKGROUND;
}
