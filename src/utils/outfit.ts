import { egeOutfitFor } from '../art/Portrait';
import { story } from '../content/story';
import type { GameState } from '../engine/types';

/** Ege'nin o anki kıyafeti: bölüm sırasına göre (13.2). */
export function currentOutfit(game: GameState) {
  return egeOutfitFor(Math.max(0, story.chapters.findIndex((c) => c.id === game.chapterId)));
}
