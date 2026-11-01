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
  | 'settings';

export type TextSpeed = 'slow' | 'normal' | 'fast';

export interface Settings {
  textSpeed: TextSpeed;
  haptics: boolean;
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

  navigate: (screen: ScreenId) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  resetAllSaves: () => void;

  newGame: () => void;
  continueGame: () => void;
  choose: (choiceId: string, timedOut?: boolean) => void;
  advance: () => void;
  resolveMiniGame: (result: MiniGameResult, score?: number) => void;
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

const defaultSettings: Settings = { textSpeed: 'normal', haptics: true };

const emptySlots = (): (SaveSlot | null)[] => Array.from({ length: SLOT_COUNT }, () => null);

export function saveLabel(game: GameState): string {
  const chapter = findChapter(story, game.chapterId);
  return `Gün ${game.stats.day} · ${chapter?.title ?? game.chapterId}`;
}

/** Her sahne geçişinde otomatik kayıt (5.5). Tek seferlik olaylar kayda yazılmaz. */
function withAutosave(game: GameState) {
  return { game, autosave: { savedAt: Date.now(), label: saveLabel(game), data: { ...game, events: [] } } };
}

export const useGameStore = create<GameStore>()(
  persist(
    (set, get) => {
      /** Motor çağrısını sarar: hata olursa oyunu bozmadan konsola yazar. */
      const step = (fn: (game: GameState) => GameState) => {
        const game = get().game;
        if (!game) return;
        try {
          set(withAutosave(fn(game)));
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
        sandbox: null,

        navigate: (screen) => set({ screen }),
        updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
        resetAllSaves: () => set({ autosave: null, slots: emptySlots(), game: null }),

        newGame: () => set({ ...withAutosave(createInitialState(story)), screen: 'story' }),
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
      version: 2,
      storage: createJSONStorage(() => localStorage),
      // Açılışta her zaman ana menüden başlanır; ekran ve canlı oyun kaydedilmez (otomatik kayıt yeterli).
      partialize: (s) => ({ settings: s.settings, autosave: s.autosave, slots: s.slots }),
      // Sürüm 1'deki kayıtlar motor öncesine ait; yalnızca ayarlar korunur.
      migrate: (persisted, version) => {
        const p = (persisted ?? {}) as Partial<GameStore>;
        if (version < 2) return { settings: { ...defaultSettings, ...p.settings }, autosave: null, slots: emptySlots() };
        return p;
      },
    },
  ),
);
