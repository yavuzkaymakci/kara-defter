import type { Effect, GameState, RelationKey, StatKey } from './types';

/** GAME_DESIGN.md 5.1 aralıkları. */
export const STAT_LIMITS: Record<StatKey, { min: number; max: number }> = {
  money: { min: 0, max: Number.MAX_SAFE_INTEGER },
  debt: { min: 0, max: Number.MAX_SAFE_INTEGER },
  day: { min: 1, max: 30 },
  rep_street: { min: 0, max: 100 },
  heat: { min: 0, max: 100 },
  energy: { min: 0, max: 3 },
};

export const RELATION_LIMITS = { min: -100, max: 100 };
export const ENERGY_PER_DAY = 3;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export interface EffectContext {
  /**
   * Hatırlanacak seçimin metni. Etki listesinde `remember` varsa aynı listedeki flag'ler
   * bu metinle `memories` içine kaydedilir; yoksa `remember` metni kullanılır.
   */
  memoryText?: string;
}

/** Etkileri sırayla uygular ve yeni bir durum döndürür; girdi durumu değişmez. */
export function applyEffects(effects: Effect[] | undefined, state: GameState, ctx: EffectContext = {}): GameState {
  if (!effects || effects.length === 0) return state;
  const s = structuredClone(state);
  for (const effect of effects) applyOne(s, effect);

  const remember = effects.find((e) => e.type === 'remember');
  if (remember) {
    const text = ctx.memoryText ?? remember.text;
    for (const e of effects) {
      if (e.type === 'flag') s.memories[e.key] = { day: s.stats.day, text, choicesAt: s.choiceLog.length };
    }
  }
  return s;
}

function setStat(s: GameState, key: StatKey, value: number) {
  const { min, max } = STAT_LIMITS[key];
  s.stats[key] = clamp(Math.round(value), min, max);
}

function addRelation(s: GameState, key: RelationKey, add: number) {
  s.relations[key] = clamp(s.relations[key] + add, RELATION_LIMITS.min, RELATION_LIMITS.max);
}

/** Taslak durumu yerinde değiştirir (yalnızca applyEffects içinden çağrılır). */
function applyOne(s: GameState, effect: Effect) {
  switch (effect.type) {
    case 'stat': {
      let v = s.stats[effect.key];
      if (effect.set !== undefined) v = effect.set;
      if (effect.add !== undefined) v += effect.add;
      setStat(s, effect.key, v);
      return;
    }
    case 'relation':
      addRelation(s, effect.key, effect.add);
      return;
    case 'flag':
      s.flags[effect.key] = effect.value;
      return;
    case 'notebook':
      if (!s.notebook.includes(effect.entryId)) {
        s.notebook.push(effect.entryId);
        s.events.push({ type: 'notebook', entryId: effect.entryId });
      }
      return;
    case 'remember':
      s.events.push({ type: 'remember', text: effect.text });
      return;
    case 'advanceDay':
      setStat(s, 'day', s.stats.day + effect.days);
      s.stats.energy = ENERGY_PER_DAY;
      s.events.push({ type: 'dayAdvanced', day: s.stats.day });
      return;
    case 'haptic':
      s.events.push({ type: 'haptic', style: effect.style });
      return;
  }
}
