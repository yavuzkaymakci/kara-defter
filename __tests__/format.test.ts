import { describe, expect, it } from 'vitest';
import { formatMoney, formatMoneyShort } from '../src/utils/format';

describe('formatMoney', () => {
  it('Türkçe binlik ayırıcı kullanır', () => {
    expect(formatMoney(750000)).toBe('750.000 ₺');
    expect(formatMoney(0)).toBe('0 ₺');
  });
});

describe('formatMoneyShort', () => {
  it('binleri B ile kısaltır', () => {
    expect(formatMoneyShort(750000)).toBe('750B ₺');
    expect(formatMoneyShort(12500)).toBe('12,5B ₺');
  });

  it('milyonları M ile kısaltır', () => {
    expect(formatMoneyShort(1_250_000)).toBe('1,3M ₺');
  });

  it('küçük tutarları olduğu gibi bırakır', () => {
    expect(formatMoneyShort(950)).toBe('950 ₺');
    expect(formatMoneyShort(-2000)).toBe('-2B ₺');
  });
});
