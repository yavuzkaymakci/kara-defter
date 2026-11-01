import { describe, expect, it } from 'vitest';
import { buildStory, nextChapterId } from '../src/engine/story';
import {
  advance,
  choose,
  clearEvents,
  createInitialState,
  enterNode,
  getCurrentNode,
  getNodeText,
  getVisibleChoices,
  resolveMiniGame,
  startChapter,
  StoryError,
  STARTING_DEBT,
  withLocative,
} from '../src/engine/storyEngine';
import type { GameState } from '../src/engine/types';
import { chapter, testFiles, testStory } from './fixtures';

const story = testStory();
const nodeId = (s: GameState) => (s.location.kind === 'node' ? s.location.nodeId : s.location.kind);

describe('buildStory', () => {
  it('bölümleri startDay sırasına dizer ve defteri toplar', () => {
    const files = testFiles().reverse();
    const s = buildStory(files);
    expect(s.chapters.map((c) => c.id)).toEqual(['s1c01', 's1c02']);
    expect(s.notebook.map((e) => e.id)).toEqual(['hasan']);
    expect(s.characters.map((c) => c.id)).toEqual(['kenan']);
    expect(nextChapterId(s, 's1c01')).toBe('s1c02');
    expect(nextChapterId(s, 's1c02')).toBeUndefined();
  });
});

describe('createInitialState', () => {
  it('ilk bölümün başlangıç düğümüne girer ve onEnter uygular', () => {
    const s = createInitialState(story);
    expect(nodeId(s)).toBe('c01_start');
    expect(s.chapterId).toBe('s1c01');
    expect(s.stats.debt).toBe(STARTING_DEBT);
    expect(s.stats.day).toBe(1);
    expect(s.stats.heat).toBe(5);
    expect(getCurrentNode(story, s)?.id).toBe('c01_start');
  });
});

describe('getVisibleChoices', () => {
  it('koşulu sağlanmayanı gizler, lockedHint olanı kilitli gösterir', () => {
    const s = createInitialState(story);
    const visible = getVisibleChoices(getCurrentNode(story, s)!, s);
    expect(visible.map((v) => [v.choice.id, v.locked])).toEqual([
      ['beg', false],
      ['deal', false],
      ['rich', true],
      ['silent', false],
    ]);
  });
});

describe('choose', () => {
  it('etkileri uygular, seçimi kaydeder ve branches ile dallanır', () => {
    let s = createInitialState(story);
    s = choose(story, s, 'deal');
    expect(s.flags.deal_with_kenan).toBe(true);
    expect(nodeId(s)).toBe('c01_deal'); // c01_after → branches
    expect(s.choiceLog).toEqual([{ chapterId: 's1c01', nodeId: 'c01_start', choiceId: 'deal', day: 1, timedOut: false }]);
    expect(s.events[0]).toEqual({ type: 'remember', text: 'Kenan bu anlaşmayı unutmayacak.' });
  });

  it('dal eşleşmezse düğüm gösterilir, dokununca next ile devam eder', () => {
    const s = choose(story, createInitialState(story), 'beg');
    expect(s.relations.kenan_trust).toBe(-5);
    expect(nodeId(s)).toBe('c01_after');
    expect(nodeId(advance(story, s))).toBe('c01_lock');
  });

  it('kilitli ya da olmayan seçeneği reddeder', () => {
    const s = createInitialState(story);
    expect(() => choose(story, s, 'rich')).toThrow(StoryError);
    expect(() => choose(story, s, 'nope')).toThrow(StoryError);
  });

  it('süre dolunca timeoutChoiceId seçilir', () => {
    const s = choose(story, createInitialState(story), 'ignored', { timedOut: true });
    expect(s.choiceLog[0]).toMatchObject({ choiceId: 'silent', timedOut: true });
    expect(s.stats.heat).toBe(6);
  });

  it('girdi durumunu değiştirmez', () => {
    const s = createInitialState(story);
    const snap = structuredClone(s);
    choose(story, s, 'deal');
    expect(s).toEqual(snap);
  });
});

describe('textVariants ve "Hatırlıyor musun?"', () => {
  it('ilk eşleşen metni kullanır', () => {
    const s = choose(story, createInitialState(story), 'deal');
    expect(getNodeText(getCurrentNode(story, s)!, s)).toBe('Anlaşma tuttu.');
    const plain = enterNode(story, createInitialState(story), 'c01_deal');
    expect(getNodeText(getCurrentNode(story, plain)!, plain)).toBe('Anlaşma.');
  });

  it('seçimin hemen ardından hatırlatmaz; sonraki seçimden ya da günden sonra bir kez hatırlatır', () => {
    const recalls = (st: GameState) => st.events.filter((e) => e.type === 'recall');
    const s = choose(story, createInitialState(story), 'deal');
    expect(s.memories.deal_with_kenan).toEqual({ day: 1, text: 'Faizi dondurun.', choicesAt: 0 });
    expect(recalls(s)).toEqual([]);

    // Bir seçim daha yapılmış gibi: dal + metin varyantı aynı flag'i okur, bildirim tek kez çıkar.
    const later = { ...s, events: [], choiceLog: [...s.choiceLog, { ...s.choiceLog[0], choiceId: 'x' }] };
    const again = enterNode(story, later, 'c01_after');
    expect(recalls(again)).toEqual([{ type: 'recall', text: 'Hatırlıyor musun? Gün 1\'de: “Faizi dondurun.”' }]);

    const nextDay = enterNode(story, { ...s, events: [], stats: { ...s.stats, day: 2 } }, 'c01_after');
    expect(recalls(nextDay)).toHaveLength(1);
  });

  it('withLocative Türkçe bulunma ekini doğru seçer', () => {
    const cases: [number, string][] = [
      [1, "1'de"], [2, "2'de"], [3, "3'te"], [4, "4'te"], [5, "5'te"], [6, "6'da"], [7, "7'de"], [8, "8'de"],
      [9, "9'da"], [10, "10'da"], [12, "12'de"], [18, "18'de"], [20, "20'de"], [26, "26'da"], [30, "30'da"],
    ];
    for (const [n, expected] of cases) expect(withLocative(n)).toBe(expected);
  });
});

describe('mini oyun', () => {
  const atLock = () => advance(story, choose(story, createInitialState(story), 'beg'));

  it.each([
    ['success', 'c01_win'],
    ['partial', 'c01_meh'],
    ['fail', 'c01_lose'],
  ] as const)('%s sonucu %s düğümüne gider', (result, target) => {
    const s = resolveMiniGame(story, atLock(), result, 42);
    expect(nodeId(s)).toBe(target);
    expect(s.lastMiniGame).toEqual({ type: 'lockpick', result, score: 42 });
  });

  it('skipIf sağlanırsa mini oyun atlanır', () => {
    const s0 = createInitialState(story);
    const trusted = { ...s0, relations: { ...s0.relations, rizza_trust: 60 } };
    expect(nodeId(advance(story, choose(story, trusted, 'beg')))).toBe('c01_win');
  });

  it('mini oyunlu düğümde advance hata verir, mini oyunsuz düğümde resolve hata verir', () => {
    expect(() => advance(story, atLock())).toThrow(StoryError);
    expect(() => resolveMiniGame(story, createInitialState(story), 'success')).toThrow(StoryError);
  });
});

describe('advance ve goto', () => {
  it('next ile ilerler, chapterEnd bölümü tamamlar', () => {
    let s = resolveMiniGame(story, advance(story, choose(story, createInitialState(story), 'beg')), 'success');
    s = advance(story, s);
    expect(nodeId(s)).toBe('c01_end');
    s = advance(story, s);
    expect(s.location).toEqual({ kind: 'chapterEnd', chapterId: 's1c01' });
    expect(s.completedChapters).toEqual(['s1c01']);
    expect(getCurrentNode(story, s)).toBeNull();
  });

  it('seçimli düğümde advance hata verir', () => {
    expect(() => advance(story, createInitialState(story))).toThrow(StoryError);
  });

  it('startChapter günü bölüm başlangıcına çeker ve goto hub çalışır', () => {
    let s = startChapter(story, createInitialState(story), 's1c02');
    expect(s.chapterId).toBe('s1c02');
    expect(s.stats.day).toBe(2);
    expect(s.notebook).toEqual(['hasan']);
    s = advance(story, s);
    expect(s.location).toEqual({ kind: 'hub' });
  });
});

describe('heat_overflow (8.4)', () => {
  it('heat 100 olunca bölümün baskın sahnesine sapar ve sonra kaldığı yere döner', () => {
    const s0 = createInitialState(story);
    const hot = { ...s0, stats: { ...s0.stats, heat: 100 } };
    let s = choose(story, hot, 'beg');
    expect(nodeId(s)).toBe('c01_heat_overflow');
    expect(s.resumeNodeId).toBe('c01_after');
    expect(s.stats.heat).toBe(40);
    expect(s.stats.money).toBe(1000);
    expect(s.events).toContainEqual({ type: 'heatOverflow' });

    s = advance(story, s); // @resume
    expect(s.resumeNodeId).toBeNull();
    expect(nodeId(s)).toBe('c01_after');
    expect(s.stats.heat).toBe(40); // dönüşte yeniden tetiklenmez
  });

  it('heat_overflow düğümü olmayan bölümde normal devam eder', () => {
    const quiet = buildStory([
      {
        path: 'x.json',
        data: chapter('s1c09', 26, [
          { id: 'c09_a', text: 'a', choices: [{ id: 'go', text: 'git', next: 'c09_b' }] },
          { id: 'c09_b', text: 'b', goto: 'chapterEnd' },
        ]),
      },
    ]);
    const s0 = createInitialState(quiet);
    const s = choose(quiet, { ...s0, stats: { ...s0.stats, heat: 100 } }, 'go');
    expect(nodeId(s)).toBe('c09_b');
  });
});

describe('koruma', () => {
  it('sonsuz branches döngüsünü yakalar', () => {
    const loop = buildStory([
      {
        path: 'loop.json',
        data: chapter('s1c01', 1, [
          { id: 'a', text: 'a', branches: [{ conditions: [], next: 'b' }] },
          { id: 'b', text: 'b', branches: [{ conditions: [], next: 'a' }] },
        ]),
      },
    ]);
    expect(() => createInitialState(loop)).toThrow(/döngü/);
  });

  it('clearEvents olayları temizler', () => {
    const s = choose(story, createInitialState(story), 'deal');
    expect(s.events.length).toBeGreaterThan(0);
    expect(clearEvents(s).events).toEqual([]);
  });
});
