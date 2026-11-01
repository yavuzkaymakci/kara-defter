import { describe, expect, it } from 'vitest';
import { collectFlagKeys, evaluate, evaluateAll } from '../src/engine/conditions';
import type { Condition } from '../src/engine/types';
import { baseState } from './fixtures';

describe('evaluate: stat ve relation', () => {
  const s = baseState({
    stats: { money: 1000, debt: 750000, day: 4, rep_street: 30, heat: 70, energy: 2 },
    relations: { kenan_trust: 10, leyla_trust: -20, rizza_trust: 0, nil_trust: 50 },
  });

  it.each([
    ['>=', 30, true],
    ['>=', 31, false],
    ['<=', 30, true],
    ['<=', 29, false],
    ['==', 30, true],
    ['==', 31, false],
    ['>', 29, true],
    ['>', 30, false],
    ['<', 31, true],
    ['<', 30, false],
  ] as const)('rep_street %s %d → %s', (op, value, expected) => {
    expect(evaluate({ type: 'stat', key: 'rep_street', op, value }, s)).toBe(expected);
  });

  it('ilişki puanlarını okur (negatif dahil)', () => {
    expect(evaluate({ type: 'relation', key: 'leyla_trust', op: '<', value: 0 }, s)).toBe(true);
    expect(evaluate({ type: 'relation', key: 'nil_trust', op: '>=', value: 50 }, s)).toBe(true);
    expect(evaluate({ type: 'relation', key: 'kenan_trust', op: '>', value: 10 }, s)).toBe(false);
  });
});

describe('evaluate: flag', () => {
  const s = baseState({ flags: { yes: true, no: false, answer: 'city', count: 0, n: 3 } });

  it('equals tam eşitlik arar (tip dahil)', () => {
    expect(evaluate({ type: 'flag', key: 'answer', equals: 'city' }, s)).toBe(true);
    expect(evaluate({ type: 'flag', key: 'answer', equals: 'brother' }, s)).toBe(false);
    expect(evaluate({ type: 'flag', key: 'no', equals: false }, s)).toBe(true);
    expect(evaluate({ type: 'flag', key: 'n', equals: '3' }, s)).toBe(false);
    expect(evaluate({ type: 'flag', key: 'missing', equals: false }, s)).toBe(false);
  });

  it('exists varlığı arar (değer false olsa bile)', () => {
    expect(evaluate({ type: 'flag', key: 'no', exists: true }, s)).toBe(true);
    expect(evaluate({ type: 'flag', key: 'missing', exists: true }, s)).toBe(false);
    expect(evaluate({ type: 'flag', key: 'missing', exists: false }, s)).toBe(true);
  });

  it('equals/exists yoksa değerin doğru olmasını arar', () => {
    expect(evaluate({ type: 'flag', key: 'yes' }, s)).toBe(true);
    expect(evaluate({ type: 'flag', key: 'no' }, s)).toBe(false);
    expect(evaluate({ type: 'flag', key: 'count' }, s)).toBe(false);
    expect(evaluate({ type: 'flag', key: 'answer' }, s)).toBe(true);
    expect(evaluate({ type: 'flag', key: 'missing' }, s)).toBe(false);
  });
});

describe('evaluate: all / any / not', () => {
  const s = baseState({ flags: { a: true }, stats: { money: 0, debt: 0, day: 1, rep_street: 0, heat: 80, energy: 3 } });
  const T: Condition = { type: 'flag', key: 'a' };
  const F: Condition = { type: 'flag', key: 'b' };

  it('birleştiricileri ve iç içe kullanımı değerlendirir', () => {
    expect(evaluate({ type: 'all', conditions: [T, T] }, s)).toBe(true);
    expect(evaluate({ type: 'all', conditions: [T, F] }, s)).toBe(false);
    expect(evaluate({ type: 'any', conditions: [F, T] }, s)).toBe(true);
    expect(evaluate({ type: 'any', conditions: [F, F] }, s)).toBe(false);
    expect(evaluate({ type: 'not', condition: F }, s)).toBe(true);
    expect(
      evaluate(
        { type: 'all', conditions: [{ type: 'not', condition: F }, { type: 'any', conditions: [F, { type: 'stat', key: 'heat', op: '>=', value: 70 }] }] },
        s,
      ),
    ).toBe(true);
  });

  it('boş all doğru, boş any yanlıştır', () => {
    expect(evaluate({ type: 'all', conditions: [] }, s)).toBe(true);
    expect(evaluate({ type: 'any', conditions: [] }, s)).toBe(false);
  });

  it('evaluateAll boş/tanımsız listeyi sağlanmış sayar', () => {
    expect(evaluateAll(undefined, s)).toBe(true);
    expect(evaluateAll([], s)).toBe(true);
    expect(evaluateAll([T, F], s)).toBe(false);
  });
});

describe('collectFlagKeys', () => {
  it('iç içe koşullardaki tüm flag anahtarlarını toplar', () => {
    const keys = collectFlagKeys([
      { type: 'flag', key: 'x' },
      { type: 'all', conditions: [{ type: 'not', condition: { type: 'flag', key: 'y' } }] },
      { type: 'any', conditions: [{ type: 'stat', key: 'heat', op: '>', value: 1 }, { type: 'flag', key: 'z' }] },
    ]);
    expect([...keys].sort()).toEqual(['x', 'y', 'z']);
  });
});
