const fullFormatter = new Intl.NumberFormat('tr-TR');

/** 750000 → "750.000 ₺" */
export function formatMoney(value: number): string {
  return `${fullFormatter.format(Math.round(value))} ₺`;
}

/** Durum çubuğu için kısaltılmış tutar: 750000 → "750B ₺", 1250000 → "1,3M ₺". */
export function formatMoneyShort(value: number): string {
  const v = Math.round(value);
  const abs = Math.abs(v);
  const sign = v < 0 ? '-' : '';
  if (abs >= 1_000_000) return `${sign}${trimDecimal(abs / 1_000_000)}M ₺`;
  if (abs >= 1_000) return `${sign}${trimDecimal(abs / 1_000)}B ₺`;
  return `${sign}${abs} ₺`;
}

function trimDecimal(n: number): string {
  const rounded = n >= 100 ? Math.round(n) : Math.round(n * 10) / 10;
  return String(rounded).replace('.', ',');
}
