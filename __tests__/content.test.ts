import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildStory, nextChapterId, type ContentFile } from '../src/engine/story';
import { advance, choose, createInitialState, enterNode, getCurrentNode, getVisibleChoices, resolveMiniGame, startChapter } from '../src/engine/storyEngine';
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

describe('Sezon 1 finali (Gün 30)', () => {
  /** Bölüm 9'u başlatıp Kenan'ın kapıya geldiği ana kadar ilerletir. */
  function atDay30(patch: (s: GameState) => GameState): GameState {
    let s = startChapter(story, patch(createInitialState(story)), 's1c09');
    s = advance(story, s); // sabah → plan
    s = choose(story, s, 'money');
    s = advance(story, s); // → gün 30
    s = advance(story, s); // → Kenan
    expect(s.stats.day).toBe(30);
    return s;
  }
  const nodeOf = (s: GameState) => (s.location.kind === 'node' ? s.location.nodeId : s.location.kind);

  it('para yetiyorsa borç kapanır, kalan para cepte kalır', () => {
    const s = choose(story, atDay30((g) => ({ ...g, stats: { ...g.stats, money: 812345 } })), 'pay');
    expect(nodeOf(s)).toBe('c09_paid');
    expect(s.stats.debt).toBe(0);
    expect(s.stats.money).toBe(812345 + 50000 - 750000);
  });

  it('eksikse ve Kenan ile anlaşma varsa süre verir', () => {
    const s = choose(story, atDay30((g) => ({ ...g, flags: { deal_with_kenan: true } })), 'pay');
    expect(nodeOf(s)).toBe('c09_favor');
    expect(s.stats.money).toBeLessThan(100);
    expect(s.stats.debt).toBe(750000 - (1500 + 50000 - (1500 + 50000) % 100));
  });

  it('eksikse ve güven düşükse kaçış mini oyunu', () => {
    const s = choose(story, atDay30((g) => g), 'pay');
    expect(nodeOf(s)).toBe('c09_flee_start');
    expect(getCurrentNode(story, s)?.minigame?.type).toBe('escape');
  });

  it('defteri teslim etmek borcu siler', () => {
    const s = choose(story, atDay30((g) => g), 'give');
    expect(s.stats.debt).toBe(0);
    expect(s.flags.gave_notebook).toBe(true);
  });

  it('Rıza güveniyorsa konteyner mini oyunu atlanır', () => {
    let s = choose(story, atDay30((g) => ({ ...g, relations: { ...g.relations, rizza_trust: 40 } })), 'give');
    s = advance(story, s); // c09_gave → intro
    s = advance(story, s); // intro → container (atlanır)
    expect(nodeOf(s)).toBe('c09_rizza_open');
  });
});

describe('Yan sahneler (tuhaf olaylar)', () => {
  it("her sahne rastgele seçimlerle oynanınca Hub'a döner ve bölüm değişmez", () => {
    expect(story.scenes.length).toBeGreaterThanOrEqual(2);
    for (const scene of story.scenes) {
      for (let seed = 1; seed <= 20; seed++) {
        const rand = rng(seed);
        const base = createInitialState(story);
        let s: GameState = enterNode(story, { ...base, chapterId: 's1c04', location: { kind: 'hub' } }, scene.startNode);
        for (let i = 0; i < 50 && s.location.kind === 'node'; i++) {
          const node = getCurrentNode(story, s)!;
          if (node.choices?.length) {
            const open = getVisibleChoices(node, s).filter((c) => !c.locked);
            s = choose(story, s, open[Math.floor(rand() * open.length)].choice.id);
          } else s = advance(story, s);
        }
        expect(s.location).toEqual({ kind: 'hub' });
        expect(s.chapterId).toBe('s1c04');
      }
    }
  });
});
