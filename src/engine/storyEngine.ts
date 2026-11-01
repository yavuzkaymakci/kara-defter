// Hikaye motoru: düğüm geçişleri. Saf fonksiyonlar; her işlem yeni bir GameState döndürür.
// Düğüme giriş sırası (8.4): onEnter → branches (ilk eşleşen) → mini oyun skipIf → düğüm gösterilir.

import { collectFlagKeys, evaluate, evaluateAll } from './conditions';
import { applyEffects, ENERGY_PER_DAY } from './effects';
import { chapterOfNode, findChapter, findNode, overflowNodeOf } from './story';
import {
  RESUME,
  type Choice,
  type Condition,
  type GameState,
  type MiniGameResult,
  type Story,
  type StoryNode,
} from './types';

export const STARTING_MONEY = 1500;
export const STARTING_DEBT = 750000;
export const HEAT_OVERFLOW_AT = 100;

/** Sonsuz branches döngüsüne karşı koruma. */
const MAX_AUTO_TRANSITIONS = 64;

export class StoryError extends Error {}

export function createInitialState(story: Story, chapterId?: string): GameState {
  const chapter = chapterId ? findChapter(story, chapterId) : story.chapters[0];
  if (!chapter) throw new StoryError('Hikayede bölüm yok.');
  const blank: GameState = {
    stats: { money: STARTING_MONEY, debt: STARTING_DEBT, day: chapter.startDay, rep_street: 0, heat: 0, energy: ENERGY_PER_DAY },
    relations: { kenan_trust: 0, leyla_trust: 0, rizza_trust: 0, nil_trust: 0 },
    flags: {},
    notebook: [],
    memories: {},
    chapterId: chapter.id,
    location: { kind: 'node', nodeId: chapter.startNode },
    resumeNodeId: null,
    completedChapters: [],
    choiceLog: [],
    lastMiniGame: null,
    hub: { seen: [], radioDay: 0, nightShiftDay: 0 },
    events: [],
  };
  return enterNode(story, blank, chapter.startNode);
}

/** Eski sürümlerden gelen kayıtlarda sonradan eklenen alanları tamamlar. */
export function normalizeState(state: GameState): GameState {
  return state.hub ? state : { ...state, hub: { seen: [], radioDay: 0, nightShiftDay: 0 } };
}

/** Bir bölümü baştan başlatır (bölüm geçişi ya da kontrol noktasından yeniden oynama). */
export function startChapter(story: Story, state: GameState, chapterId: string): GameState {
  const chapter = findChapter(story, chapterId);
  if (!chapter) throw new StoryError(`Bölüm yok: ${chapterId}`);
  const s = structuredClone(state);
  s.chapterId = chapter.id;
  s.resumeNodeId = null;
  if (s.stats.day < chapter.startDay) {
    s.stats.day = chapter.startDay;
    s.stats.energy = ENERGY_PER_DAY;
  }
  return enterNode(story, s, chapter.startNode);
}

export function getCurrentNode(story: Story, state: GameState): StoryNode | null {
  if (state.location.kind !== 'node') return null;
  return findNode(story, state.location.nodeId) ?? null;
}

/** textVariants içinde koşulu ilk sağlanan metin; yoksa düğümün kendi metni. */
export function getNodeText(node: StoryNode, state: GameState): string {
  return node.textVariants?.find((v) => evaluateAll(v.conditions, state))?.text ?? node.text;
}

export interface VisibleChoice {
  choice: Choice;
  /** Koşul sağlanmadı ama lockedHint olduğu için kilitli gösteriliyor. */
  locked: boolean;
}

/** Koşulu sağlanmayan seçenekler gizlenir; lockedHint varsa kilitli olarak gösterilir. */
export function getVisibleChoices(node: StoryNode, state: GameState): VisibleChoice[] {
  const out: VisibleChoice[] = [];
  for (const choice of node.choices ?? []) {
    const ok = evaluateAll(choice.conditions, state);
    if (ok) out.push({ choice, locked: false });
    else if (choice.lockedHint) out.push({ choice, locked: true });
  }
  return out;
}

function requireNode(story: Story, state: GameState): StoryNode {
  const node = getCurrentNode(story, state);
  if (!node) throw new StoryError('Şu an bir hikaye düğümünde değilsin.');
  return node;
}

/**
 * Bir seçimi uygular. `timedOut` true ise süre dolmuştur ve `timer.timeoutChoiceId`
 * koşulları sağlanmasa bile seçilir.
 */
export function choose(story: Story, state: GameState, choiceId: string, opts: { timedOut?: boolean } = {}): GameState {
  const node = requireNode(story, state);
  const timedOut = opts.timedOut === true;
  const id = timedOut ? node.timer?.timeoutChoiceId : choiceId;
  if (timedOut && !id) throw new StoryError(`Bu düğümde zamanlayıcı yok: ${node.id}`);
  const choice = node.choices?.find((c) => c.id === id);
  if (!choice) throw new StoryError(`Seçenek yok: ${node.id}/${id}`);
  if (!timedOut && !evaluateAll(choice.conditions, state)) throw new StoryError(`Seçenek kilitli: ${node.id}/${id}`);

  let s = applyEffects(choice.effects, state, { memoryText: choice.text });
  if (s === state) s = structuredClone(state);
  s.choiceLog.push({ chapterId: s.chapterId, nodeId: node.id, choiceId: choice.id, day: s.stats.day, timedOut });
  return transition(story, s, choice.next);
}

/** Seçimi ve mini oyunu olmayan düğümde ilerler: `next`, yoksa `goto`. */
export function advance(story: Story, state: GameState): GameState {
  const node = requireNode(story, state);
  if (node.choices?.length) throw new StoryError(`Bu düğümde seçim yapılmalı: ${node.id}`);
  if (node.minigame) throw new StoryError(`Bu düğümde mini oyun oynanmalı: ${node.id}`);
  if (node.next) return transition(story, state, node.next);
  if (node.goto === 'hub') return { ...state, location: { kind: 'hub' } };
  if (node.goto === 'chapterEnd') {
    const completed = state.completedChapters.includes(state.chapterId)
      ? state.completedChapters
      : [...state.completedChapters, state.chapterId];
    return { ...state, completedChapters: completed, location: { kind: 'chapterEnd', chapterId: state.chapterId } };
  }
  throw new StoryError(`Düğümün çıkışı yok: ${node.id}`);
}

/** Mini oyun sonucunu uygular ve ilgili sonuç düğümüne geçer. */
export function resolveMiniGame(story: Story, state: GameState, result: MiniGameResult, score = 0): GameState {
  const node = requireNode(story, state);
  if (!node.minigame) throw new StoryError(`Bu düğümde mini oyun yok: ${node.id}`);
  const s: GameState = { ...state, lastMiniGame: { type: node.minigame.type, result, score } };
  return transition(story, s, node.minigame.outcomes[result]);
}

/** Bir düğüme geçiş. heat 100'e ulaştıysa önce bölümün heat_overflow sahnesine sapar. */
function transition(story: Story, state: GameState, target: string): GameState {
  let s = state;
  let to = target;

  if (to === RESUME) {
    if (!s.resumeNodeId) throw new StoryError('Dönülecek düğüm yok (@resume).');
    to = s.resumeNodeId;
    s = { ...s, resumeNodeId: null };
  } else if (s.stats.heat >= HEAT_OVERFLOW_AT && s.resumeNodeId === null) {
    const chapterId = chapterOfNode(story, to) ?? s.chapterId;
    const overflow = overflowNodeOf(story, chapterId);
    if (overflow && overflow !== to) {
      s = { ...s, resumeNodeId: to, events: [...s.events, { type: 'heatOverflow' }] };
      to = overflow;
    }
  }
  return enterNode(story, s, to);
}

/** Düğüme girer: onEnter → branches → skipIf. Görünmez geçişleri sonuna kadar takip eder. */
export function enterNode(story: Story, state: GameState, nodeId: string): GameState {
  let s = state;
  let id = nodeId;
  for (let hop = 0; hop < MAX_AUTO_TRANSITIONS; hop++) {
    const node = findNode(story, id);
    if (!node) throw new StoryError(`Düğüm yok: ${id}`);
    s = { ...s, location: { kind: 'node', nodeId: id }, chapterId: chapterOfNode(story, id) ?? s.chapterId };
    s = applyEffects(node.onEnter, s);

    const branch = node.branches?.find((b) => evaluateAll(b.conditions, s));
    if (branch) {
      s = withRecall(s, branch.conditions);
      if (branch.next === RESUME) return transition(story, s, RESUME);
      id = branch.next;
      continue;
    }

    const mg = node.minigame;
    if (mg?.skipIf?.length && mg.skipTo && evaluateAll(mg.skipIf, s)) {
      id = mg.skipTo;
      continue;
    }

    const variant = node.textVariants?.find((v) => evaluateAll(v.conditions, s));
    if (variant) s = withRecall(s, variant.conditions);
    return s;
  }
  throw new StoryError(`Sonsuz dallanma döngüsü: ${nodeId}`);
}

/**
 * Eşleşen koşullar "hatırlanacak" bir seçimin flag'ini okuyorsa
 * "Hatırlıyor musun? Gün 4'te: …" bildirimi üretir. Seçimin hemen ardından değil,
 * araya en az bir seçim ya da gün girdikten sonra gösterilir; aynı bildirim tekrarlanmaz.
 */
function withRecall(state: GameState, conditions: Condition[]): GameState {
  for (const key of collectFlagKeys(conditions)) {
    const memory = state.memories[key];
    if (!memory || !evaluate({ type: 'flag', key }, state)) continue;
    const later = state.choiceLog.length > memory.choicesAt + 1 || state.stats.day > memory.day;
    if (!later) continue;
    const text = `Hatırlıyor musun? Gün ${withLocative(memory.day)}: “${memory.text}”`;
    if (state.events.some((e) => e.type === 'recall' && e.text === text)) continue;
    return { ...state, events: [...state.events, { type: 'recall', text }] };
  }
  return state;
}

// Sayının okunuşundaki son kelimeye göre ek: bir'de, üç'te, altı'da, on'da, yirmi'de, kırk'ta...
const ONES_SUFFIX = ['', 'de', 'de', 'te', 'te', 'te', 'da', 'de', 'de', 'da'];
const TENS_SUFFIX = ['de', 'da', 'de', 'da', 'ta', 'de', 'ta', 'te', 'de', 'da']; // 0 → yüz'de

/** Sayıya Türkçe bulunma eki ekler: 1'de, 3'te, 6'da, 10'da, 20'de, 30'da. */
export function withLocative(n: number): string {
  const ones = n % 10;
  const suffix = ones !== 0 ? ONES_SUFFIX[ones] : TENS_SUFFIX[Math.floor(n / 10) % 10];
  return `${n}'${suffix}`;
}

/** UI'nın olayları gösterdikten sonra çağırdığı temizlik. */
export function clearEvents(state: GameState): GameState {
  return state.events.length ? { ...state, events: [] } : state;
}
