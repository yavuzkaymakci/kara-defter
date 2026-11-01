import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildStory, nextChapterId, type ContentFile } from '../src/engine/story';
import { advance, choose, createInitialState, getCurrentNode, getVisibleChoices, resolveMiniGame, startChapter } from '../src/engine/storyEngine';
import type { GameState, MiniGameResult, Story } from '../src/engine/types';
import { validateContent } from '../src/engine/validator';
import { BACKGROUND_KEYS } from '../src/theme/backgrounds';

// Gerçek içerik (content/season1) üzerinde doğrulama ve rastgele uçtan uca oynanış.
const dir = join(import.meta.dirname, '..', 'content', 'season1');
const files: ContentFile[] = readdirSync(dir)
  .filter((f) => f.endsWith('.json'))
  .map((f) => ({ path: f, data: JSON.parse(readFileSync(join(dir, f), 'utf-8')) }));
const story = buildStory(files);

function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const RESULTS: MiniGameResult[] = ['success', 'partial', 'fail'];

/** Bir bölümü rastgele kararlarla bitene kadar (bölüm sonu ya da Hub) oynar. */
function playChapter(st: Story, start: GameState, rand: () => number): GameState {
  let s = start;
  for (let step = 0; step < 500; step++) {
    if (s.location.kind !== 'node') return s;
    const node = getCurrentNode(st, s)!;
    if (node.choices?.length) {
      const open = getVisibleChoices(node, s).filter((c) => !c.locked);
      if (node.timer && rand() < 0.15) s = choose(st, s, '', { timedOut: true });
      else {
        expect(open.length, `${node.id}: açık seçenek yok`).toBeGreaterThan(0);
        s = choose(st, s, open[Math.floor(rand() * open.length)].choice.id);
      }
    } else if (node.minigame) {
      s = resolveMiniGame(st, s, RESULTS[Math.floor(rand() * 3)], 50);
    } else {
      s = advance(st, s);
    }
    // Bazen heat'i zorla 100'e çıkar ki baskın sahneleri de denensin.
    if (rand() < 0.03) s = { ...s, stats: { ...s.stats, heat: 100 } };
  }
  throw new Error(`Bölüm 500 adımda bitmedi: ${s.chapterId}`);
}

describe('content/season1', () => {
  it('doğrulayıcıdan hatasız geçer', () => {
    const report = validateContent(files, { backgroundKeys: BACKGROUND_KEYS });
    expect(report.errors).toEqual([]);
  });

  it('her bölüm rastgele kararlarla sonuna kadar oynanabilir', () => {
    for (let seed = 1; seed <= 150; seed++) {
      const rand = rng(seed);
      let s = createInitialState(story);
      for (;;) {
        s = playChapter(story, s, rand);
        const next = nextChapterId(story, s.chapterId);
        if (!next) break;
        s = startChapter(story, s, next);
      }
      expect(s.completedChapters.length + (s.location.kind === 'hub' ? 1 : 0)).toBeGreaterThan(0);
    }
  });
});
