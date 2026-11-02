import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { story } from '../content/story';
import * as hub from '../engine/hub';
import { findChapter } from '../engine/story';
import {
  advance as engineAdvance,
  choose as engineChoose,
  clearEvents,
  createInitialState,
  normalizeState,
  resolveMiniGame as engineResolveMiniGame,
} from '../engine/storyEngine';
import type { GameState, MiniGameResult, MiniGameType } from '../engine/types';

export type ScreenId =
  | 'menu'
  | 'story'
  | 'hub'
  | 'notebook'
  | 'relations'
  | 'minigame'
  | 'chapters'
  | 'settings'
  | 'gallery';

export type TextSpeed = 'slow' | 'normal' | 'fast';

export interface Settings {
  textSpeed: TextSpeed;
  haptics: boolean;
  /** Yağmur, sis, paralaks, titreme ve ışık titremesi kapalı (13.7). */
  reducedEffects: boolean;
}

/** Bir kayıt yuvası: motorun oyun durumu + listede gösterilecek etiket. */
export interface SaveSlot {
  savedAt: number;
  label: string;
  data: GameState;
}

export const SLOT_COUNT = 3;

/** Geliştirici menüsünden doğrudan açılan mini oyun. */
export interface Sandbox {
  type: MiniGameType;
  difficulty: 1 | 2 | 3 | 4 | 5;
  params?: Record<string, unknown>;
}

interface GameStore {
  screen: ScreenId;
  settings: Settings;
  /** Oynanan oyun. Kalıcı değildir; açılışta otomatik kayıttan yüklenir. */
  game: GameState | null;
  autosave: SaveSlot | null;
  slots: (SaveSlot | null)[];
  /** Bölüm başı kontrol noktaları (5.5): bölümü yeniden oynamak için. */
  checkpoints: Record<string, GameState>;

  navigate: (screen: ScreenId) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  resetAllSaves: () => void;

  newGame: () => void;
  continueGame: () => void;
  choose: (choiceId: string, timedOut?: boolean) => void;
  advance: () => void;
  resolveMiniGame: (result: MiniGameResult, score?: number) => void;
  saveToSlot: (index: number) => void;
  loadSlot: (index: number) => void;
  deleteSlot: (index: number) => void;
  /** Bölümü kontrol noktasından yeniden başlatır (otomatik kaydın üstüne yazar). */
  replayChapter: (chapterId: string) => void;
  /** Bölüm sonundan sonraki bölüme geçer; sezon bittiyse ana menüye döner. */
  continueAfterChapter: () => void;
  /** Gösterilen motor olaylarını temizler (kaydı etkilemez). */
  consumeEvents: () => void;
  /** Geliştirici menüsü için doğrudan durum değişikliği. */
  debugSetGame: (update: (game: GameState) => GameState) => void;
  sandbox: Sandbox | null;
  openSandbox: (sandbox: Sandbox | null) => void;

  // Gün Merkezi (Hub)
  hubWork: (result: MiniGameResult, score: number, night: boolean) => void;
  hubInfo: () => void;
  hubNotebook: () => void;
  hubPay: (amount: number) => void;
  hubRest: () => void;
  hubRadio: () => void;
  hubEndDay: () => void;
}

const prefersReducedMotion = typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
const defaultSettings: Settings = { textSpeed: 'normal', haptics: true, reducedEffects: prefersReducedMotion };

const emptySlots = (): (SaveSlot | null)[] => Array.from({ length: SLOT_COUNT }, () => null);

export function saveLabel(game: GameState): string {
  const chapter = findChapter(story, game.chapterId);
  return `Gün ${game.stats.day} · ${chapter?.title ?? game.chapterId}`;
}

const stripEvents = (game: GameState): GameState => ({ ...game, events: [] });

function toSlot(game: GameState): SaveSlot {
  return { savedAt: Date.now(), label: saveLabel(game), data: stripEvents(game) };
}

/** Her sahne geçişinde otomatik kayıt (5.5). Tek seferlik olaylar kayda yazılmaz. */
function withAutosave(game: GameState) {
  return { game, autosave: toSlot(game) };
}

export const useGameStore = create<GameStore>()(
  persist(
    (set, get) => {
      /** Motor çağrısını sarar: hata olursa oyunu bozmadan konsola yazar. */
      const step = (fn: (game: GameState) => GameState) => {
        const game = get().game;
        if (!game) return;
        try {
          const next = fn(game);
          // Yeni bir bölüme girildiyse başlangıcı kontrol noktası olarak saklanır.
          const checkpoints =
            next.chapterId !== game.chapterId ? { ...get().checkpoints, [next.chapterId]: stripEvents(next) } : get().checkpoints;
          set({ ...withAutosave(next), checkpoints });
        } catch (e) {
          console.error('[hikaye motoru]', e);
        }
      };

      return {
        screen: 'menu',
        settings: defaultSettings,
        game: null,
        autosave: null,
        slots: emptySlots(),
        checkpoints: {},
        sandbox: null,

        navigate: (screen) => set({ screen }),
        updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
        resetAllSaves: () => set({ autosave: null, slots: emptySlots(), checkpoints: {}, game: null }),

        newGame: () => {
          const game = createInitialState(story);
          set({ ...withAutosave(game), checkpoints: { ...get().checkpoints, [game.chapterId]: stripEvents(game) }, screen: 'story' });
        },
        saveToSlot: (index) => {
          const game = get().game;
          if (!game) return;
          set({ slots: get().slots.map((s, i) => (i === index ? toSlot(game) : s)) });
        },
        loadSlot: (index) => {
          const slot = get().slots[index];
          if (slot) set({ ...withAutosave(normalizeState(slot.data)), screen: 'story' });
        },
        deleteSlot: (index) => set({ slots: get().slots.map((s, i) => (i === index ? null : s)) }),
        replayChapter: (chapterId) => {
          const cp = get().checkpoints[chapterId];
          if (cp) set({ ...withAutosave(normalizeState(cp)), screen: 'story' });
        },
        continueGame: () => {
          const save = get().autosave;
          if (save) set({ game: normalizeState(save.data), screen: 'story' });
        },
        choose: (choiceId, timedOut = false) => step((g) => engineChoose(story, g, choiceId, { timedOut })),
        advance: () => step((g) => engineAdvance(story, g)),
        resolveMiniGame: (result, score = 0) => step((g) => engineResolveMiniGame(story, g, result, score)),
        continueAfterChapter: () => {
          const game = get().game;
          if (!game) return;
          if (!hub.hubSummary(story, game).nextChapter) return set({ screen: 'menu' });
          step((g) => hub.afterChapterEnd(story, g));
        },
        consumeEvents: () => {
          const game = get().game;
          if (game?.events.length) set({ game: clearEvents(game) });
        },
        debugSetGame: (update) => step(update),
        openSandbox: (sandbox) => set({ sandbox, screen: sandbox ? 'minigame' : 'menu' }),

        hubWork: (result, score, night) => step((g) => hub.doWork(g, result, score, night)),
        hubInfo: () => step((g) => hub.gatherInfo(story, g)),
        hubNotebook: () => step((g) => hub.inspectNotebook(story, g)),
        hubPay: (amount) => step((g) => hub.payDebt(g, amount)),
        hubRest: () => step((g) => hub.rest(g)),
        hubRadio: () => step((g) => hub.listenRadio(story, g)),
        hubEndDay: () => step((g) => hub.endDay(story, g)),
      };
    },
    {
      name: 'kara-defter',
      version: 3,
      storage: createJSONStorage(() => localStorage),
      // Açılışta her zaman ana menüden başlanır; ekran ve canlı oyun kaydedilmez (otomatik kayıt yeterli).
      partialize: (s) => ({ settings: s.settings, autosave: s.autosave, slots: s.slots, checkpoints: s.checkpoints }),
      // Sürüm 1'deki kayıtlar motor öncesine ait; yalnızca ayarlar korunur. Sürüm 3 kontrol noktalarını ekledi.
      migrate: (persisted, version) => {
        const p = (persisted ?? {}) as Partial<GameStore>;
        if (version < 2) return { settings: { ...defaultSettings, ...p.settings }, autosave: null, slots: emptySlots(), checkpoints: {} };
        if (version < 3) return { ...p, checkpoints: {}, settings: { ...defaultSettings, ...p.settings } };
        return { ...p, settings: { ...defaultSettings, ...p.settings } };
      },
    },
  ),
);
