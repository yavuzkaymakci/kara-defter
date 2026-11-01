import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { GameState } from '../engine/types';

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

interface GameStore {
  screen: ScreenId;
  settings: Settings;
  autosave: SaveSlot | null;
  slots: (SaveSlot | null)[];

  navigate: (screen: ScreenId) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  resetAllSaves: () => void;
}

const defaultSettings: Settings = { textSpeed: 'normal', haptics: true };

const emptySlots = (): (SaveSlot | null)[] => Array.from({ length: SLOT_COUNT }, () => null);

export const useGameStore = create<GameStore>()(
  persist(
    (set) => ({
      screen: 'menu',
      settings: defaultSettings,
      autosave: null,
      slots: emptySlots(),

      navigate: (screen) => set({ screen }),
      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
      resetAllSaves: () => set({ autosave: null, slots: emptySlots() }),
    }),
    {
      name: 'kara-defter',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      // Açılışta her zaman ana menüden başlanır; ekran kaydedilmez.
      partialize: (s) => ({ settings: s.settings, autosave: s.autosave, slots: s.slots }),
    },
  ),
);
