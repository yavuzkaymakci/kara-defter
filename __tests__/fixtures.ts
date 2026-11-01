import { buildStory, type ContentFile } from '../src/engine/story';
import type { Chapter, GameState, StoryNode } from '../src/engine/types';

export function baseState(overrides: Partial<GameState> = {}): GameState {
  return {
    stats: { money: 1000, debt: 750000, day: 1, rep_street: 0, heat: 0, energy: 3 },
    relations: { kenan_trust: 0, leyla_trust: 0, rizza_trust: 0, nil_trust: 0 },
    flags: {},
    notebook: [],
    memories: {},
    chapterId: 's1c01',
    location: { kind: 'node', nodeId: 'c01_start' },
    resumeNodeId: null,
    completedChapters: [],
    choiceLog: [],
    lastMiniGame: null,
    hub: { seen: [], radioDay: 0, nightShiftDay: 0 },
    events: [],
    ...overrides,
  };
}

export function chapter(id: string, startDay: number, nodes: StoryNode[], startNode = nodes[0].id): Chapter {
  return { id, title: id, startDay, startNode, nodes: Object.fromEntries(nodes.map((n) => [n.id, n])) };
}

/** Motor testleri için iki bölümlük küçük hikaye. */
export function testChapters(): Chapter[] {
  const c1 = chapter('s1c01', 1, [
    {
      id: 'c01_start',
      text: 'Kapı çalıyor.',
      speaker: 'kenan',
      background: 'door',
      onEnter: [{ type: 'stat', key: 'heat', add: 5 }],
      timer: { seconds: 8, timeoutChoiceId: 'silent' },
      choices: [
        { id: 'beg', text: 'Yalvar', effects: [{ type: 'relation', key: 'kenan_trust', add: -5 }], next: 'c01_after' },
        {
          id: 'deal',
          text: 'Faizi dondurun.',
          effects: [
            { type: 'flag', key: 'deal_with_kenan', value: true },
            { type: 'remember', text: 'Kenan bu anlaşmayı unutmayacak.' },
          ],
          next: 'c01_after',
        },
        {
          id: 'rich',
          text: 'Parayı ver',
          conditions: [{ type: 'stat', key: 'money', op: '>=', value: 5000 }],
          lockedHint: 'Yeterli paran yok',
          next: 'c01_after',
        },
        { id: 'secret', text: 'Gizli', conditions: [{ type: 'flag', key: 'never' }], next: 'c01_after' },
        { id: 'silent', text: '...', effects: [{ type: 'stat', key: 'heat', add: 1 }], next: 'c01_after' },
      ],
    },
    {
      id: 'c01_after',
      text: 'Gittiler.',
      branches: [{ conditions: [{ type: 'flag', key: 'deal_with_kenan' }], next: 'c01_deal' }],
      next: 'c01_lock',
    },
    {
      id: 'c01_deal',
      text: 'Anlaşma.',
      textVariants: [{ conditions: [{ type: 'flag', key: 'deal_with_kenan' }], text: 'Anlaşma tuttu.' }],
      next: 'c01_lock',
    },
    {
      id: 'c01_lock',
      text: 'Kilit.',
      minigame: {
        type: 'lockpick',
        difficulty: 2,
        outcomes: { success: 'c01_win', partial: 'c01_meh', fail: 'c01_lose' },
        skipIf: [{ type: 'relation', key: 'rizza_trust', op: '>=', value: 50 }],
        skipTo: 'c01_win',
      },
    },
    { id: 'c01_win', text: 'Açıldı.', next: 'c01_end' },
    { id: 'c01_meh', text: 'Ses çıktı.', onEnter: [{ type: 'stat', key: 'heat', add: 10 }], next: 'c01_end' },
    { id: 'c01_lose', text: 'Açılmadı.', next: 'c01_end' },
    { id: 'c01_end', text: 'Siluet.', cliffhanger: true, goto: 'chapterEnd' },
    {
      id: 'c01_heat_overflow',
      text: 'Baskın!',
      onEnter: [
        { type: 'stat', key: 'heat', set: 40 },
        { type: 'stat', key: 'money', add: -500 },
      ],
      next: '@resume',
    },
  ]);
  const c2 = chapter('s1c02', 2, [
    { id: 'c02_start', text: 'Defter.', onEnter: [{ type: 'notebook', entryId: 'hasan' }], goto: 'hub' },
  ]);
  return [c1, c2];
}

export function testFiles(chapters: Chapter[] = testChapters()): ContentFile[] {
  return [
    ...chapters.map((c) => ({ path: `content/${c.id}.json`, data: c })),
    { path: 'content/notebook.json', data: { entries: [{ id: 'hasan', title: 'Hasan Usta', text: 'Kayıp.' }] } },
    { path: 'content/characters.json', data: { characters: [{ id: 'kenan', name: 'Kenan' }] } },
  ];
}

export function testStory() {
  return buildStory(testFiles());
}
