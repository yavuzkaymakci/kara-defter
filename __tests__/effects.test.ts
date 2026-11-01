import { describe, expect, it } from 'vitest';
import { applyEffects } from '../src/engine/effects';
import { baseState } from './fixtures';

describe('applyEffects', () => {
  it('girdi durumunu değiştirmez', () => {
    const s = baseState();
    const snapshot = structuredClone(s);
    const next = applyEffects([{ type: 'stat', key: 'money', add: 500 }, { type: 'flag', key: 'a', value: true }], s);
    expect(s).toEqual(snapshot);
    expect(next).not.toBe(s);
    expect(next.stats.money).toBe(1500);
  });

  it('boş etki listesinde aynı nesneyi döndürür', () => {
    const s = baseState();
    expect(applyEffects(undefined, s)).toBe(s);
    expect(applyEffects([], s)).toBe(s);
  });

  it('stat: önce set sonra add uygulanır', () => {
    const s = applyEffects([{ type: 'stat', key: 'heat', set: 20, add: 5 }], baseState());
    expect(s.stats.heat).toBe(25);
  });

  it('stat aralıkları sınırlanır (5.1)', () => {
    let s = applyEffects(
      [
        { type: 'stat', key: 'heat', add: 250 },
        { type: 'stat', key: 'rep_street', add: -10 },
        { type: 'stat', key: 'money', add: -99999 },
        { type: 'stat', key: 'energy', add: 7 },
        { type: 'stat', key: 'day', set: 45 },
      ],
      baseState(),
    );
    expect(s.stats).toMatchObject({ heat: 100, rep_street: 0, money: 0, energy: 3, day: 30 });
    s = applyEffects([{ type: 'stat', key: 'debt', add: -1_000_000 }], s);
    expect(s.stats.debt).toBe(0);
  });

  it('ilişki puanı -100..100 aralığında kalır', () => {
    const s = applyEffects(
      [
        { type: 'relation', key: 'kenan_trust', add: 150 },
        { type: 'relation', key: 'leyla_trust', add: -150 },
        { type: 'relation', key: 'nil_trust', add: 7 },
      ],
      baseState(),
    );
    expect(s.relations).toMatchObject({ kenan_trust: 100, leyla_trust: -100, nil_trust: 7 });
  });

  it('flag string, sayı ve boolean değer alabilir', () => {
    const s = applyEffects(
      [
        { type: 'flag', key: 'elevator_answer', value: 'city' },
        { type: 'flag', key: 'count', value: 2 },
        { type: 'flag', key: 'took_ferry', value: true },
      ],
      baseState(),
    );
    expect(s.flags).toEqual({ elevator_answer: 'city', count: 2, took_ferry: true });
  });

  it('defter girişi bir kez açılır ve olay üretir', () => {
    let s = applyEffects([{ type: 'notebook', entryId: 'hasan' }], baseState());
    s = applyEffects([{ type: 'notebook', entryId: 'hasan' }], s);
    expect(s.notebook).toEqual(['hasan']);
    expect(s.events).toEqual([{ type: 'notebook', entryId: 'hasan' }]);
  });

  it('advanceDay günü ilerletir ve enerjiyi yeniler', () => {
    const s = applyEffects([{ type: 'advanceDay', days: 2 }], baseState({ stats: { ...baseState().stats, day: 3, energy: 0 } }));
    expect(s.stats.day).toBe(5);
    expect(s.stats.energy).toBe(3);
    expect(s.events).toContainEqual({ type: 'dayAdvanced', day: 5 });
  });

  it('remember ve haptic olay üretir', () => {
    const s = applyEffects([{ type: 'remember', text: 'Unutmayacak.' }, { type: 'haptic', style: 'heavy' }], baseState());
    expect(s.events).toEqual([
      { type: 'remember', text: 'Unutmayacak.' },
      { type: 'haptic', style: 'heavy' },
    ]);
  });

  it('remember ile birlikte yazılan flag hafızaya gün ve metinle kaydedilir', () => {
    const start = baseState({ stats: { ...baseState().stats, day: 4 } });
    const s = applyEffects(
      [
        { type: 'flag', key: 'night_shift', value: true },
        { type: 'remember', text: 'Rıza bunu hatırlayacak.' },
      ],
      start,
      { memoryText: 'Kabul et' },
    );
    expect(s.memories).toEqual({ night_shift: { day: 4, text: 'Kabul et', choicesAt: 0 } });

    const noCtx = applyEffects([{ type: 'flag', key: 'x', value: 1 }, { type: 'remember', text: 'Not' }], start);
    expect(noCtx.memories.x).toEqual({ day: 4, text: 'Not', choicesAt: 0 });

    const noRemember = applyEffects([{ type: 'flag', key: 'y', value: 1 }], start);
    expect(noRemember.memories).toEqual({});
  });
});
