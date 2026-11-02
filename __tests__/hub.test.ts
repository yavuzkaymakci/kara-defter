import { describe, expect, it } from 'vitest';
import {
  afterChapterEnd,
  doWork,
  endDay,
  gatherInfo,
  hubActions,
  hubSummary,
  inspectNotebook,
  listenRadio,
  NIGHT_SHIFT_HEAT,
  payDebt,
  rest,
  workPay,
} from '../src/engine/hub';
import { buildStory } from '../src/engine/story';
import type { GameState, HubEvent } from '../src/engine/types';
import { baseState, chapter, testFiles } from './fixtures';

const events: HubEvent[] = [
  { id: 'gossip', action: 'info', title: 'Dedikodu', text: 'Kahvede konuşuyorlar.', effects: [{ type: 'stat', key: 'rep_street', add: 2 }] },
  { id: 'hasan_clue', action: 'info', title: 'Hasan', text: 'Bir ipucu.', once: true, conditions: [{ type: 'stat', key: 'day', op: '>=', value: 5 }] },
  { id: 'radio_kerem', action: 'radio', title: 'Radyo', text: 'Kerem?', once: true, speaker: 'kenan' },
  { id: 'patient', action: 'info', title: 'Hastane', text: '-', once: true, scene: 'x_patient', conditions: [{ type: 'flag', key: 'go_hospital' }] },
];

const story = buildStory([
  ...testFiles(),
  { path: 'c3.json', data: chapter('s1c03', 6, [{ id: 'c03_start', text: 'Liman.', cliffhanger: true, goto: 'hub' }]) },
  { path: 'hub.json', data: { hubEvents: events } },
  {
    path: 'scenes.json',
    data: {
      scenes: [
        {
          id: 'x_patient',
          title: 'Kayıtsız Hasta',
          startDay: 0,
          startNode: 'x_p1',
          nodes: {
            x_p1: { id: 'x_p1', text: 'Hastane.', choices: [{ id: 'sit', text: 'Otur', effects: [{ type: 'flag', key: 'met_patient', value: true }], next: 'x_p2' }] },
            x_p2: { id: 'x_p2', text: 'Adını söylüyor.', goto: 'hub' },
          },
        },
      ],
    },
  },
  {
    path: 'nb.json',
    data: { entries: [{ id: 'page2', title: 'İkinci sayfa', text: 'İsimler.', hubUnlock: { conditions: [{ type: 'flag', key: 'read_once' }] } }] },
  },
]);

const inHub = (overrides: Partial<GameState['stats']> = {}): GameState =>
  baseState({ chapterId: 's1c02', location: { kind: 'hub' }, stats: { ...baseState().stats, day: 4, ...overrides } });

const messages = (s: GameState) => s.events.filter((e) => e.type === 'message');

describe('Hub akışı', () => {
  it('bölüm sonunda ertesi sabaha geçilir; gün gelmemişse Hub açılır, gelmişse bölüm başlar', () => {
    const ended = baseState({ chapterId: 's1c02', location: { kind: 'chapterEnd', chapterId: 's1c02' } });
    const hubbed = afterChapterEnd(story, { ...ended, stats: { ...ended.stats, day: 3, energy: 0 } });
    expect(hubbed.location).toEqual({ kind: 'hub' });
    expect(hubbed.stats).toMatchObject({ day: 4, energy: 3 });
    const started = afterChapterEnd(story, { ...ended, stats: { ...ended.stats, day: 5 } });
    expect(started.chapterId).toBe('s1c03');
    expect(started.location).toEqual({ kind: 'node', nodeId: 'c03_start' });
  });

  it('hubSummary sonraki bölüme kalan günü verir', () => {
    expect(hubSummary(story, inHub()).daysUntilChapter).toBe(2);
    expect(hubSummary(story, inHub()).nextChapter?.id).toBe('s1c03');
  });

  it('günü bitirince enerji yenilenir; bölüm günü gelince bölüm başlar', () => {
    let s = endDay(story, inHub({ energy: 0 }));
    expect(s.stats).toMatchObject({ day: 5, energy: 3 });
    expect(s.location).toEqual({ kind: 'hub' });
    s = endDay(story, s);
    expect(s.chapterId).toBe('s1c03');
    expect(s.stats.day).toBe(6);
  });
});

describe('Hub aksiyonları', () => {
  it('çalışma enerji harcar, para kazandırır ve kart üretir', () => {
    const s = doWork(inHub(), 'success', 100);
    expect(s.stats.energy).toBe(2);
    expect(s.stats.money).toBe(1000 + workPay('success', 100, { night: false, rizzaBonus: false }));
    expect(messages(s)).toHaveLength(1);
  });

  it('ücret sonuç, skor, Rıza ve gece vardiyasına göre değişir', () => {
    expect(workPay('fail', 0, { night: false, rizzaBonus: false })).toBe(1500);
    expect(workPay('partial', 50, { night: false, rizzaBonus: false })).toBe(6500);
    expect(workPay('success', 100, { night: false, rizzaBonus: false })).toBe(12000);
    expect(workPay('success', 100, { night: false, rizzaBonus: true })).toBe(13800);
    expect(workPay('success', 100, { night: true, rizzaBonus: false })).toBe(36000);
  });

  it('gece vardiyası yalnızca night_shift flag\'iyle, günde bir kez ve heat karşılığında', () => {
    expect(hubActions(story, inHub()).some((a) => a.id === 'nightShift')).toBe(false);
    const s0 = { ...inHub(), flags: { night_shift: true } };
    expect(hubActions(story, s0).find((a) => a.id === 'nightShift')?.available).toBe(true);
    const s1 = doWork(s0, 'success', 80, true);
    expect(s1.stats.heat).toBe(NIGHT_SHIFT_HEAT);
    expect(hubActions(story, s1).find((a) => a.id === 'nightShift')?.available).toBe(false);
  });

  it('heat 100 olursa baskın: paranın çeyreği gider, heat 50 olur', () => {
    const s = doWork({ ...inHub({ heat: 98, money: 40000 }), flags: { night_shift: true } }, 'fail', 0, true);
    expect(s.stats.heat).toBe(50);
    expect(s.stats.money).toBe(Math.round((40000 + 4500) * 0.75));
    expect(s.events.some((e) => e.type === 'heatOverflow')).toBe(true);
  });

  it('bilgi toplama: bir kez görülecek olay önce gelir, sonra tekrar etmez', () => {
    let s = gatherInfo(story, inHub({ day: 5 }), () => 0.99);
    expect(messages(s)[0]).toMatchObject({ title: 'Hasan' });
    expect(s.hub.seen).toEqual(['hasan_clue']);
    s = gatherInfo(story, { ...s, events: [] }, () => 0.99);
    expect(messages(s)[0]).toMatchObject({ title: 'Dedikodu' });
    expect(s.stats.rep_street).toBe(2);
    expect(s.stats.energy).toBe(1);
  });

  it('koşulu sağlanmayan olay seçilmez', () => {
    const s = gatherInfo(story, inHub({ day: 4 }), () => 0);
    expect(messages(s)[0]).toMatchObject({ title: 'Dedikodu' });
  });

  it('radyo yalnızca gece (enerji bitince) ve günde bir kez', () => {
    expect(hubActions(story, inHub()).find((a) => a.id === 'radio')?.available).toBe(false);
    const night = inHub({ energy: 0 });
    expect(hubActions(story, night).find((a) => a.id === 'radio')?.available).toBe(true);
    let s = listenRadio(story, night, () => 0);
    expect(messages(s)[0]).toMatchObject({ title: 'Radyo', speaker: 'kenan' });
    expect(hubActions(story, s).find((a) => a.id === 'radio')?.available).toBe(false);
    s = listenRadio(story, { ...s, events: [], hub: { ...s.hub, radioDay: 0 } }, () => 0);
    expect(messages(s)[0].type === 'message' && messages(s)[0]).toMatchObject({ title: 'Radyo' });
  });

  it('yan sahneli olay sahneyi oynatır, sahne Hub\'a döner ve bölüm değişmez', async () => {
    const { choose, advance } = await import('../src/engine/storyEngine');
    let s = gatherInfo(story, { ...inHub(), flags: { go_hospital: true } }, () => 0.99);
    expect(s.location).toEqual({ kind: 'node', nodeId: 'x_p1' });
    expect(s.chapterId).toBe('s1c02');
    s = choose(story, s, 'sit');
    s = advance(story, s);
    expect(s.location).toEqual({ kind: 'hub' });
    expect(s.flags.met_patient).toBe(true);
    expect(s.chapterId).toBe('s1c02');
  });

  it('defteri incele koşulu sağlanan girişi açar', () => {
    expect(hubActions(story, inHub()).find((a) => a.id === 'notebook')?.available).toBe(false);
    const s = inspectNotebook(story, { ...inHub(), flags: { read_once: true } });
    expect(s.notebook).toContain('page2');
    expect(s.stats.energy).toBe(2);
  });

  it('ödeme paradan ve borçtan fazla olamaz', () => {
    let s = payDebt(inHub({ money: 50000, debt: 30000 }), 99999);
    expect(s.stats).toMatchObject({ money: 20000, debt: 0 });
    s = payDebt(inHub({ money: 5000 }), 20000);
    expect(s.stats).toMatchObject({ money: 0, debt: 745000 });
    expect(payDebt(inHub({ money: 0 }), 100)).toEqual(inHub({ money: 0 }));
  });

  it('dinlenme tüm enerjiyi harcar ve heat düşürür', () => {
    const s = rest(inHub({ heat: 35, energy: 2 }));
    expect(s.stats).toMatchObject({ energy: 0, heat: 25 });
  });
});
