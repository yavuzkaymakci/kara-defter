// GAME_DESIGN.md 7.2 renk paleti. CSS tarafında aynı değerler tokens.css içinde değişken olarak durur;
// canvas (mini oyunlar) gibi CSS kullanamayan yerler bu dosyayı okur.
export const colors = {
  bg: '#0B0F1A',
  surface: '#151B2B',
  accent: '#F2994A',
  danger: '#E5484D',
  text: '#E6E8EE',
  textDim: '#8A93A6',
} as const;

export type ColorKey = keyof typeof colors;
