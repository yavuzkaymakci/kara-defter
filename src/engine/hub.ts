// Gün Merkezi (Hub, GAME_DESIGN.md 5.2). Saf fonksiyonlar; bölümler arasındaki serbest günleri yönetir.
// Hub, bir bölüm bitip sonraki bölümün başlangıç gününe kadar sürer; o gün gelince bölüm otomatik başlar.

import { evaluateAll } from './conditions';
import { applyEffects, ENERGY_PER_DAY } from './effects';
import { findChapter, nextChapterId } from './story';
import { enterNode, startChapter } from './storyEngine';
import type { Chapter, GameState, HubEvent, HubEventAction, MiniGameResult, NotebookEntry, Story } from './types';

export const NIGHT_SHIFT_MULTIPLIER = 3;
export const NIGHT_SHIFT_HEAT = 6;
export const REST_HEAT = -10;
/** heat 100'e ulaşınca baskın: paranın bu oranı gider, heat bu değere iner. */
export const RAID_MONEY_LOSS = 0.25;
export const RAID_HEAT_AFTER = 50;
/** rizza_trust bu değerin üstündeyse Rıza iyi işleri sana verir. */
export const RIZZA_BONUS_TRUST = 30;
export const RIZZA_BONUS = 0.15;

export type HubActionId = 'work' | 'nightShift' | 'info' | 'notebook' | 'pay' | 'rest' | 'radio';

export interface HubAction {
  id: HubActionId;
  energy: number;
  available: boolean;
  /** Kullanılamıyorsa kısa neden. */
  reason?: string;
}

export interface HubSummary {
  nextChapter?: Chapter;
  /** Sonraki bölüme kalan gün (0 ise bugün başlıyor). */
  daysUntilChapter: number;
}

export function hubSummary(story: Story, state: GameState): HubSummary {
  const nextId = nextChapterId(story, state.chapterId);
  const nextChapter = nextId ? findChapter(story, nextId) : undefined;
  return { nextChapter, daysUntilChapter: nextChapter ? Math.max(0, nextChapter.startDay - state.stats.day) : 0 };
}

/**
 * Bölüm sonundan sonra: bölümler gece biter, önce ertesi sabaha geçilir.
 * Sıradaki bölümün günü geldiyse o başlar, gelmediyse Hub açılır.
 */
export function afterChapterEnd(story: Story, state: GameState): GameState {
  const { nextChapter } = hubSummary(story, state);
  if (!nextChapter) return state; // sezon sonu
  const morning = applyEffects([{ type: 'advanceDay', days: 1 }], state);
  if (morning.stats.day >= nextChapter.startDay) return startChapter(story, morning, nextChapter.id);
  return { ...morning, location: { kind: 'hub' } };
}

/** Kara Defter'in Hub'ında kullanılabilecek aksiyonlar ve neden kapalı oldukları. */
export function hubActions(story: Story, state: GameState): HubAction[] {
  const { energy } = state.stats;
  const tired = energy < 1 ? 'Enerjin kalmadı' : undefined;
  const nightDone = state.hub.nightShiftDay === state.stats.day;
  const radioDone = state.hub.radioDay === state.stats.day;
  const actions: (HubAction | null)[] = [
    { id: 'work', energy: 1, available: !tired, reason: tired },
    state.flags.night_shift === true
      ? { id: 'nightShift', energy: 1, available: !tired && !nightDone, reason: tired ?? (nightDone ? 'Bu gece çalıştın' : undefined) }
      : null,
    { id: 'info', energy: 1, available: !tired, reason: tired },
    {
      id: 'notebook',
      energy: 1,
      available: !tired && Boolean(eligibleNotebookEntry(story, state)),
      reason: tired ?? (eligibleNotebookEntry(story, state) ? undefined : 'Şimdilik yeni bir şey yok'),
    },
    { id: 'pay', energy: 0, available: state.stats.money > 0 && state.stats.debt > 0, reason: state.stats.debt <= 0 ? 'Borç kapandı' : 'Paran yok' },
    { id: 'rest', energy: energy, available: energy > 0, reason: energy > 0 ? undefined : 'Zaten dinleniyorsun' },
    {
      id: 'radio',
      energy: 0,
      available: energy === 0 && !radioDone,
      reason: radioDone ? 'Bu gece dinledin' : energy > 0 ? 'Radyo gece çalışır' : undefined,
    },
  ];
  return actions.filter((a): a is HubAction => a !== null);
}

/** Limanda çalışma (Yük Yerleştirme) ücreti. score: 0–100. */
export function workPay(result: MiniGameResult, score: number, opts: { night: boolean; rizzaBonus: boolean }): number {
  const base = result === 'success' ? 9000 : result === 'partial' ? 5000 : 1500;
  let pay = base + Math.round(Math.max(0, Math.min(100, score)) * 30);
  if (opts.rizzaBonus) pay *= 1 + RIZZA_BONUS;
  if (opts.night) pay *= NIGHT_SHIFT_MULTIPLIER;
  return Math.round(pay / 100) * 100;
}

function spendEnergy(state: GameState, amount: number): GameState {
  return { ...state, stats: { ...state.stats, energy: Math.max(0, state.stats.energy - amount) } };
}

function message(state: GameState, title: string, text: string, speaker?: string): GameState {
  return { ...state, events: [...state.events, { type: 'message', title, text, speaker }] };
}

/** heat 100'e ulaştıysa baskın: para kaybı, heat düşer. Oyunu bitirmez (8.4 ile aynı ruh). */
function checkRaid(state: GameState): GameState {
  if (state.stats.heat < 100) return state;
  const loss = Math.round(state.stats.money * RAID_MONEY_LOSS);
  let s = applyEffects(
    [
      { type: 'stat', key: 'money', add: -loss },
      { type: 'stat', key: 'heat', set: RAID_HEAT_AFTER },
      { type: 'haptic', style: 'heavy' },
    ],
    state,
  );
  s = { ...s, events: [...s.events, { type: 'heatOverflow' }] };
  return message(
    s,
    'Baskın',
    `Gece kapın kırıldı. Ev didik didik arandı, saklandığın her köşe açıldı. ${loss.toLocaleString('tr-TR')} TL'n gitti.`,
  );
}

export function doWork(state: GameState, result: MiniGameResult, score: number, night = false): GameState {
  const pay = workPay(result, score, { night, rizzaBonus: state.relations.rizza_trust >= RIZZA_BONUS_TRUST });
  let s = spendEnergy(state, 1);
  s = applyEffects([{ type: 'stat', key: 'money', add: pay }, ...(night ? [{ type: 'stat' as const, key: 'heat' as const, add: NIGHT_SHIFT_HEAT }] : [])], s);
  if (night) s = { ...s, hub: { ...s.hub, nightShiftDay: s.stats.day } };
  const title = night ? 'Gece vardiyası' : 'Limanda bir gün';
  const text =
    result === 'success'
      ? `Rıza Usta tek kelime etmeden zarfı uzatıyor. ${pay.toLocaleString('tr-TR')} TL.`
      : result === 'partial'
        ? `Gemi yarım kalkıyor. Rıza söyleniyor ama parayı veriyor: ${pay.toLocaleString('tr-TR')} TL.`
        : `Yükler devriliyor, ustabaşı bağırıyor. Elinde sadece ${pay.toLocaleString('tr-TR')} TL kalıyor.`;
  return checkRaid(message(s, title, text));
}

function pickWeighted<T extends { weight?: number }>(items: T[], rand: () => number): T | undefined {
  const total = items.reduce((sum, i) => sum + (i.weight ?? 1), 0);
  let r = rand() * total;
  for (const item of items) {
    r -= item.weight ?? 1;
    if (r < 0) return item;
  }
  return items[items.length - 1];
}

export function eligibleHubEvents(story: Story, state: GameState, action: HubEventAction): HubEvent[] {
  return story.hubEvents.filter(
    (e) => e.action === action && !(e.once && state.hub.seen.includes(e.id)) && evaluateAll(e.conditions, state),
  );
}

function runHubEvent(story: Story, state: GameState, event: HubEvent): GameState {
  let s = applyEffects(event.effects, state);
  if (s === state) s = { ...state };
  if (event.once) s = { ...s, hub: { ...s.hub, seen: [...s.hub.seen, event.id] } };
  const scene = event.scene ? findChapter(story, event.scene) : undefined;
  // Yan sahne: Hub'dan çıkıp sahnenin ilk düğümüne girilir; sahne "goto: hub" ile Hub'a döner.
  if (scene) return enterNode(story, s, scene.startNode);
  return message(s, event.title, event.text, event.speaker);
}

/** "Bilgi topla": koşulu sağlanan olaylardan ağırlıklı rastgele birini oynatır. Bir kez görülenler önceliklidir. */
export function gatherInfo(story: Story, state: GameState, rand: () => number = Math.random): GameState {
  const s = spendEnergy(state, 1);
  const pool = eligibleHubEvents(story, s, 'info');
  const fresh = pool.filter((e) => e.once);
  const event = pickWeighted(fresh.length ? fresh : pool, rand);
  if (!event) return message(s, 'Sokaklar', 'Bugün kimse konuşmak istemiyor. Kapılar yüzüne kapanıyor.');
  return checkRaid(runHubEvent(story, s, event));
}

/** "Radyoyu dinle": gece, günde bir kez. Koşula bağlı mesaj; yoksa parazit. */
export function listenRadio(story: Story, state: GameState, rand: () => number = Math.random): GameState {
  const s: GameState = { ...state, hub: { ...state.hub, radioDay: state.stats.day } };
  const pool = eligibleHubEvents(story, s, 'radio');
  const fresh = pool.filter((e) => e.once);
  const event = pickWeighted(fresh.length ? fresh : pool, rand);
  if (!event) return message(s, 'Radyo', 'Sadece parazit. Uzun, boğuk bir hışırtı. Kapatmaya kıyamıyorsun.');
  return runHubEvent(story, s, event);
}

/** "Defteri incele" ile açılabilecek ilk giriş. */
export function eligibleNotebookEntry(story: Story, state: GameState): NotebookEntry | undefined {
  return story.notebook.find((e) => e.hubUnlock && !state.notebook.includes(e.id) && evaluateAll(e.hubUnlock.conditions, state));
}

export function inspectNotebook(story: Story, state: GameState): GameState {
  const entry = eligibleNotebookEntry(story, state);
  if (!entry) return state;
  const s = applyEffects([{ type: 'notebook', entryId: entry.id }], spendEnergy(state, 1));
  return message(s, entry.title, entry.text);
}

/** Kenan'a ödeme (0 enerji). Paradan fazlası ya da borçtan fazlası ödenemez. */
export function payDebt(state: GameState, amount: number): GameState {
  const paid = Math.max(0, Math.min(Math.round(amount), state.stats.money, state.stats.debt));
  if (paid === 0) return state;
  const s = applyEffects(
    [
      { type: 'stat', key: 'money', add: -paid },
      { type: 'stat', key: 'debt', add: -paid },
    ],
    state,
  );
  const text =
    s.stats.debt === 0
      ? 'Kenan zarfı sayıyor, bir daha sayıyor. "Kapandı," diyor. Sesinde ilk kez şaşkınlık var.'
      : `Kenan parayı sayıp cebine koyuyor. "Kalan ${s.stats.debt.toLocaleString('tr-TR')}. Takvim işliyor, evlat."`;
  return message(s, 'Ödeme', text, 'kenan');
}

/** Dinlen: kalan tüm enerji gider, heat düşer. */
export function rest(state: GameState): GameState {
  if (state.stats.energy <= 0) return state;
  const s = applyEffects([{ type: 'stat', key: 'heat', add: REST_HEAT }], spendEnergy(state, state.stats.energy));
  return message(s, 'Dinlenme', 'Perdeleri çekip uyuyorsun. Sokak bir süreliğine seni unutuyor.');
}

/** Günü bitirir. Sonraki bölümün günü geldiyse bölüm başlar. */
export function endDay(story: Story, state: GameState): GameState {
  const s = applyEffects([{ type: 'advanceDay', days: 1 }], state);
  const { nextChapter, daysUntilChapter } = hubSummary(story, s);
  if (nextChapter && daysUntilChapter <= 0) return startChapter(story, s, nextChapter.id);
  return { ...s, stats: { ...s.stats, energy: ENERGY_PER_DAY } };
}
