// 13. Görsel Kimlik: noir çizgi roman paleti. Temel renkler 7.2'den (theme/colors.ts).

export const ink = {
  /** Saf siyah değil: mor-lacivert gölge. */
  shadow: '#120e18',
  shadowSoft: '#1d1726',
  night: '#0b0f1a',
  wall: '#141a2a',
  sodium: '#F2994A',
  sodiumSoft: 'rgba(242,153,74,0.35)',
  moon: '#8fb3e8',
  moonSoft: 'rgba(143,179,232,0.28)',
  neonPink: '#ff4f8b',
  neonCyan: '#4fe3ff',
  neonGreen: '#3ddc84',
  danger: '#E5484D',
  paper: '#d8cdb4',
  caption: '#e9d8a6',
} as const;

/** Karakter imza renkleri (13.1). */
export const signature = {
  ege: '#8fb3d9',
  kenan: '#d4a02a',
  leyla: '#d6453d',
  rizza: '#b5532a',
  nil: '#4fae7f',
  aksoy: '#f2c14a',
} as const;

export const skin = {
  ege: '#c99a80',
  kenan: '#c4957a',
  leyla: '#d4a890',
  rizza: '#b07c62',
  nil: '#e0b090',
  nurse: '#caa08a',
} as const;
