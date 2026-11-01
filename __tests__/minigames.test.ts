import { describe, expect, it } from 'vitest';
import { CargoGame } from '../src/minigames/cargo/CargoGame';
import { seededRandom } from '../src/minigames/core/util';
import { EscapeGame, MAX_HITS } from '../src/minigames/escape/EscapeGame';
import { FrequencyGame } from '../src/minigames/frequency/FrequencyGame';
import { LockpickGame } from '../src/minigames/lockpick/LockpickGame';
import { NegotiationGame } from '../src/minigames/negotiation/NegotiationGame';
import { StealthGame } from '../src/minigames/stealth/StealthGame';

const cfg = (difficulty: 1 | 2 | 3 | 4 | 5 = 2, params?: Record<string, unknown>, seed = 7) => ({ difficulty, params, rand: seededRandom(seed) });

describe('Kilit Açma', () => {
  it('pim sayısı zorlukla 3–5 arası', () => {
    expect(new LockpickGame(cfg(1)).pins).toBe(3);
    expect(new LockpickGame(cfg(3)).pins).toBe(4);
    expect(new LockpickGame(cfg(5)).pins).toBe(5);
  });

  it('bölgede dokunmak pim oturtur; hatasız bitince başarı', () => {
    const g = new LockpickGame(cfg(1));
    while (!g.outcome) {
      g.angle = g.zoneCenter;
      g.pointerDown();
    }
    expect(g.pinsSet).toBe(3);
    expect(g.outcome.result).toBe('success');
  });

  it('2–3 hata kısmi, 4 hata başarısız', () => {
    const partial = new LockpickGame(cfg(1));
    partial.angle = partial.zoneCenter + Math.PI;
    partial.pointerDown();
    partial.pointerDown();
    while (!partial.outcome) {
      partial.angle = partial.zoneCenter;
      partial.pointerDown();
    }
    expect(partial.outcome.result).toBe('partial');

    const fail = new LockpickGame(cfg(1));
    for (let i = 0; i < 4; i++) {
      fail.angle = fail.zoneCenter + Math.PI;
      fail.pointerDown();
    }
    expect(fail.outcome?.result).toBe('fail');
  });

  it('süre dolarsa başarısız', () => {
    const g = new LockpickGame(cfg(2, { dark: true }));
    expect(g.timeLimit).toBeLessThan(new LockpickGame(cfg(2)).timeLimit);
    for (let t = 0; t < 40 && !g.outcome; t += 0.05) g.update(0.05);
    expect(g.outcome?.result).toBe('fail');
  });
});

describe('Yük Yerleştirme', () => {
  it('çakışan ya da taşan yerleşimi reddeder', () => {
    const g = new CargoGame(cfg());
    expect(g.canPlace([[0, 0], [1, 0]], 5, 0)).toBe(false);
    expect(g.canPlace([[0, 0]], 0, 0)).toBe(true);
    g.tray[0] = { shape: [[0, 0]], color: '#fff' };
    expect(g.place(0, 0, 0)).toBe(true);
    g.tray[0] = { shape: [[0, 0]], color: '#fff' };
    expect(g.place(0, 0, 0)).toBe(false);
  });

  it('doluluğa göre sonuç: tam dolu başarı', () => {
    const g = new CargoGame(cfg());
    for (let r = 0; r < g.rows; r++) {
      for (let c = 0; c < g.cols; c++) {
        g.tray[0] = { shape: [[0, 0]], color: '#fff' };
        g.place(0, c, r);
      }
    }
    expect(g.outcome).toEqual({ result: 'success', score: 100 });
  });

  it('süre dolunca az doluluk başarısız, çöp süre yer', () => {
    const g = new CargoGame(cfg());
    g.trash(1);
    expect(g.elapsed).toBe(3);
    for (let t = 0; t < 80 && !g.outcome; t += 0.05) g.update(0.05);
    expect(g.outcome?.result).toBe('fail');
  });
});

describe('Kaçış', () => {
  it('çarpışmasız mesafeyi tamamlamak başarı', () => {
    const g = new EscapeGame(cfg(1));
    g.resize(390);
    for (let t = 0; t < 120 && !g.outcome; t += 0.05) {
      g.obstacles = [];
      g.update(0.05);
    }
    expect(g.outcome?.result).toBe('success');
  });

  it(`${MAX_HITS} çarpışma yakalanma demek`, () => {
    const g = new EscapeGame(cfg(3));
    g.resize(390);
    for (let t = 0; t < 120 && !g.outcome; t += 0.05) {
      g.obstacles = g.obstacles.filter((o) => o.lane === g.lane);
      g.update(0.05);
    }
    expect(g.hits).toBe(MAX_HITS);
    expect(g.outcome?.result).toBe('fail');
  });

  it('şerit 0–2 arasında kalır', () => {
    const g = new EscapeGame(cfg());
    g.moveLane(-1);
    g.moveLane(-1);
    expect(g.lane).toBe(0);
    g.moveLane(1);
    g.moveLane(1);
    g.moveLane(1);
    expect(g.lane).toBe(2);
  });
});

describe('Gizlenme', () => {
  it('üretilen her haritada hedefe giden yol var', () => {
    for (let seed = 1; seed <= 40; seed++) {
      for (const mode of [undefined, 'follow']) {
        const g = new StealthGame(cfg(((seed % 5) + 1) as 1 | 2 | 3 | 4 | 5, mode ? { mode } : undefined, seed));
        // bfs özel; yolu bir dolaşma ile doğrula
        const seen = new Set([g.start.join()]);
        const queue = [g.start];
        while (queue.length) {
          const [c, r] = queue.shift()!;
          for (const [dc, dr] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
            const n: [number, number] = [c + dc, r + dr];
            if (g.isFree(n) && !seen.has(n.join())) {
              seen.add(n.join());
              queue.push(n);
            }
          }
        }
        expect(seen.has(g.goal.join()), `seed ${seed}`).toBe(true);
        if (mode) expect(g.targetPath.length).toBeGreaterThan(5);
      }
    }
  });

  it('duvara yürünmez, görüş konisi duvarda kesilir', () => {
    const g = new StealthGame(cfg());
    g.walls = new Set(['3,9']);
    g.guards = [];
    g.move(0, -1);
    expect(g.player).toEqual([3, 10]);
    expect(g.turns).toBe(0);
    const cone = g.cone([3, 5], [0, 1], 4);
    expect(cone.has('3,6')).toBe(true);
    expect(cone.has('3,9')).toBe(false);
    expect(cone.has('2,7')).toBe(true);
  });

  it('görülünce başa döner; iki kez görülmek başarısızlık', () => {
    const g = new StealthGame(cfg());
    g.walls = new Set();
    g.guards = [{ path: [[3, 6], [3, 7], [3, 8]], index: 2, dir: 1 }];
    g.move(0, -1); // (3,9): devriyenin hemen önü
    expect(g.spots).toBe(1);
    expect(g.player).toEqual(g.start);
    g.move(0, -1);
    expect(g.outcome?.result).toBe('fail');
  });

  it('takipte çok uzaklaşmak başarısızlık', () => {
    const g = new StealthGame(cfg(1, { mode: 'follow' }));
    g.guards = [];
    for (let i = 0; i < 20 && !g.outcome; i++) g.move(0, 0);
    expect(g.outcome?.result).toBe('fail');
  });
});

describe('Pazarlık', () => {
  it('ilgiye göre not verir', () => {
    const g = new NegotiationGame(cfg(2));
    expect(g.grade(95)).toBe('good');
    expect(g.grade(50)).toBe('ok');
    expect(g.grade(10)).toBe('bad');
  });

  it('üç iyi teklif başarı, sabrı tüketmek kötü tur', () => {
    const good = new NegotiationGame(cfg(1));
    while (!good.outcome) {
      good.interest = 99;
      good.offer();
      for (let i = 0; i < 30; i++) good.update(0.05);
      good.interest = 99;
    }
    expect(good.outcome.result).toBe('success');

    const slow = new NegotiationGame(cfg(5));
    for (let t = 0; t < 120 && !slow.outcome; t += 0.05) slow.update(0.05);
    expect(slow.grades).toEqual(['bad', 'bad', 'bad']);
    expect(slow.outcome?.result).toBe('fail');
  });
});

describe('Frekans Yakalama', () => {
  it('doğru frekansı tutmak hızlıysa başarı', () => {
    const g = new FrequencyGame(cfg(1));
    g.tune(g.target - g.freq);
    for (let t = 0; t < 5 && !g.outcome; t += 0.05) g.update(0.05);
    expect(g.outcome?.result).toBe('success');
  });

  it('frekans aralık dışına çıkmaz; süre dolarsa başarısız', () => {
    const g = new FrequencyGame(cfg(3));
    g.tune(-100);
    expect(g.freq).toBe(87.5);
    g.tune(100);
    expect(g.freq).toBe(108);
    for (let t = 0; t < 60 && !g.outcome; t += 0.05) g.update(0.05);
    expect(g.outcome?.result).toBe('fail');
  });
});
