import type { CompareOp, Condition, GameState } from './types';

function compare(a: number, op: CompareOp, b: number): boolean {
  switch (op) {
    case '>=':
      return a >= b;
    case '<=':
      return a <= b;
    case '==':
      return a === b;
    case '>':
      return a > b;
    case '<':
      return a < b;
  }
}

/**
 * Tek bir koşulu değerlendirir.
 * Flag koşulu: `equals` verilmişse eşitlik, yoksa `exists` verilmişse varlık,
 * ikisi de yoksa değerin "doğru" olması (true, sıfır olmayan sayı, boş olmayan metin) aranır.
 */
export function evaluate(condition: Condition, state: GameState): boolean {
  switch (condition.type) {
    case 'stat':
      return compare(state.stats[condition.key], condition.op, condition.value);
    case 'relation':
      return compare(state.relations[condition.key], condition.op, condition.value);
    case 'flag': {
      const has = Object.prototype.hasOwnProperty.call(state.flags, condition.key);
      const value = state.flags[condition.key];
      if (condition.equals !== undefined) return has && value === condition.equals;
      if (condition.exists !== undefined) return has === condition.exists;
      return has && Boolean(value);
    }
    case 'all':
      return condition.conditions.every((c) => evaluate(c, state));
    case 'any':
      return condition.conditions.some((c) => evaluate(c, state));
    case 'not':
      return !evaluate(condition.condition, state);
  }
}

/** Koşul listesinin tamamı sağlanıyor mu? Boş ya da tanımsız liste her zaman sağlanır. */
export function evaluateAll(conditions: Condition[] | undefined, state: GameState): boolean {
  return !conditions || conditions.every((c) => evaluate(c, state));
}

/** Koşul ağacında okunan tüm flag anahtarları. */
export function collectFlagKeys(conditions: Condition[] | undefined, out: Set<string> = new Set()): Set<string> {
  for (const c of conditions ?? []) {
    if (!c) continue;
    if (c.type === 'flag') out.add(c.key);
    else if (c.type === 'all' || c.type === 'any') collectFlagKeys(c.conditions, out);
    else if (c.type === 'not') collectFlagKeys([c.condition], out);
  }
  return out;
}
