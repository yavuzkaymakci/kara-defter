import { describe, expect, it } from 'vitest';
import type { ContentFile } from '../src/engine/story';
import type { Chapter } from '../src/engine/types';
import { validateContent } from '../src/engine/validator';
import { chapter, testChapters, testFiles } from './fixtures';

const messages = (files: ContentFile[]) => {
  const r = validateContent(files);
  return { errors: r.errors.map((e) => e.message), warnings: r.warnings.map((w) => w.message), report: r };
};

/** Test hikayesini kopyalayıp bir düğümünü değiştirir. */
function mutate(fn: (chapters: Chapter[]) => void): ContentFile[] {
  const chapters = structuredClone(testChapters());
  fn(chapters);
  return testFiles(chapters);
}

describe('validateContent', () => {
  it('geçerli test hikayesinde hata yok', () => {
    const { errors, report } = messages(testFiles());
    expect(errors).toEqual([]);
    expect(report.chapterCount).toBe(2);
    expect(report.nodeCount).toBe(10);
  });

  it('var olmayan düğüme giden next / outcomes / branches / seçimleri yakalar', () => {
    const { errors } = messages(
      mutate(([c1]) => {
        c1.nodes.c01_win.next = 'yok_1';
        c1.nodes.c01_lock.minigame!.outcomes.partial = 'yok_2';
        c1.nodes.c01_after.branches![0].next = 'yok_3';
        c1.nodes.c01_start.choices![0].next = 'yok_4';
      }),
    );
    for (const id of ['yok_1', 'yok_2', 'yok_3', 'yok_4']) expect(errors.some((e) => e.includes(id))).toBe(true);
  });

  it('yetim düğümleri yakalar', () => {
    const { errors } = messages(mutate(([c1]) => (c1.nodes.c01_lone = { id: 'c01_lone', text: 'Kimse gelmez.', next: 'c01_end' })));
    expect(errors).toContain('Yetim düğüm: hiçbir yerden ulaşılamıyor.');
  });

  it('çıkışı olmayan düğümleri yakalar (koşullu dallar tek başına yetmez)', () => {
    const { errors } = messages(
      mutate(([c1]) => {
        delete c1.nodes.c01_win.next;
        delete c1.nodes.c01_after.next;
      }),
    );
    expect(errors).toContain('Düğümün çıkışı yok (seçim, next, goto ya da mini oyun gerekli).');
    expect(errors.some((e) => e.startsWith('Hiçbir dal eşleşmezse'))).toBe(true);
  });

  it('geçersiz stat / relation anahtarlarını yakalar (koşul ve etki)', () => {
    const { errors } = messages(
      mutate(([c1]) => {
        c1.nodes.c01_win.onEnter = [{ type: 'stat', key: 'para' as never, add: 1 }];
        c1.nodes.c01_start.choices![0].effects = [{ type: 'relation', key: 'kerem_trust' as never, add: 1 }];
        c1.nodes.c01_start.choices![1].conditions = [
          { type: 'all', conditions: [{ type: 'stat', key: 'isi' as never, op: '>=', value: 1 }] },
        ];
      }),
    );
    expect(errors).toContain('Geçersiz stat anahtarı: para');
    expect(errors).toContain('Geçersiz relation anahtarı: kerem_trust');
    expect(errors).toContain('Geçersiz stat anahtarı: isi');
  });

  it('timeoutChoiceId seçenekler arasında yoksa hata verir', () => {
    const { errors } = messages(mutate(([c1]) => (c1.nodes.c01_start.timer!.timeoutChoiceId = 'kac')));
    expect(errors).toContain('timer.timeoutChoiceId seçenekler arasında yok: kac');
  });

  it('yazılıp okunmayan ve okunup yazılmayan flag için uyarı verir', () => {
    const { warnings, errors } = messages(
      mutate(([c1]) => {
        c1.nodes.c01_win.onEnter = [{ type: 'flag', key: 'found_jacket', value: true }];
        c1.nodes.c01_lose.textVariants = [{ conditions: [{ type: 'flag', key: 'met_aksoy' }], text: 'x' }];
      }),
    );
    expect(errors).toEqual([]);
    expect(warnings).toContain('Flag yazılıyor ama hiç okunmuyor: found_jacket');
    expect(warnings).toContain('Flag okunuyor ama hiç yazılmıyor: met_aksoy');
    // Test hikayesindeki "never" flag'i de okunuyor ama yazılmıyor:
    expect(warnings).toContain('Flag okunuyor ama hiç yazılmıyor: never');
  });

  it("kodun okuduğu/yazdığı flag'ler uyarıdan muaf tutulabilir", () => {
    const r = validateContent(testFiles(), { codeWrittenFlags: ['never'] });
    expect(r.warnings.map((w) => w.message)).not.toContain('Flag okunuyor ama hiç yazılmıyor: never');
  });

  it('yinelenen id, anahtar uyuşmazlığı ve yanlış startNode yakalanır', () => {
    const { errors } = messages(
      mutate(([c1, c2]) => {
        c1.nodes.c01_start.choices![1].id = 'beg';
        c1.nodes.c01_win.id = 'baska';
        c2.nodes.c01_end = { id: 'c01_end', text: 'kopya', goto: 'hub' };
        c2.startNode = 'yok';
      }),
    );
    expect(errors).toContain("Yinelenen seçenek id'si: beg");
    expect(errors).toContain('Düğüm anahtarı ile id farklı: "c01_win" ≠ "baska"');
    expect(errors.some((e) => e.startsWith("Yinelenen düğüm id'si"))).toBe(true);
    expect(errors).toContain('startNode bu bölümde yok: yok');
  });

  it('mini oyun yapısını denetler', () => {
    const { errors } = messages(
      mutate(([c1]) => {
        const mg = c1.nodes.c01_lock.minigame!;
        mg.type = 'chess' as never;
        mg.difficulty = 9 as never;
        delete mg.skipTo;
      }),
    );
    expect(errors).toContain('Geçersiz mini oyun tipi: chess');
    expect(errors).toContain('Mini oyun difficulty 1–5 arası tam sayı olmalı.');
    expect(errors).toContain('skipIf var ama skipTo yok.');
  });

  it('defterde olmayan girişi ve geçersiz etki tiplerini yakalar', () => {
    const { errors } = messages(
      mutate(([c1]) => {
        c1.nodes.c01_win.onEnter = [{ type: 'notebook', entryId: 'nevra' }, { type: 'teleport' } as never];
      }),
    );
    expect(errors).toContain('Defterde böyle bir giriş yok: nevra');
    expect(errors).toContain('Geçersiz etki tipi: teleport');
  });

  it('heat_overflow heat düşürmeli; @resume yalnızca orada kullanılabilir', () => {
    const { errors } = messages(
      mutate(([c1]) => {
        c1.nodes.c01_heat_overflow.onEnter = [{ type: 'stat', key: 'money', add: -1 }];
        c1.nodes.c01_win.next = '@resume';
      }),
    );
    expect(errors).toContain('heat_overflow düğümü onEnter içinde heat değerini düşürmeli.');
    expect(errors).toContain('@resume yalnızca heat_overflow sahnesinde kullanılabilir.');
  });

  it('yazım rehberi uzunluklarını ve eksik cliffhanger\'ı uyarı olarak bildirir', () => {
    const { warnings } = messages(
      mutate(([c1, c2]) => {
        c1.nodes.c01_start.choices![0].text = 'Lütfen biraz daha zaman verin, abim mutlaka geri dönecek.';
        c1.nodes.c01_win.text = 'x'.repeat(300);
        c2.nodes.c02_start.cliffhanger = false;
      }),
    );
    expect(warnings.some((w) => w.startsWith('Seçenek metni uzun'))).toBe(true);
    expect(warnings.some((w) => w.startsWith('Metin uzun (300'))).toBe(true);
    expect(warnings).toContain('Bölümde cliffhanger: true olan düğüm yok.');
  });

  it('bozuk yapılarda çökmez', () => {
    const files: ContentFile[] = [
      { path: 'garip.json', data: [1, 2, 3] },
      {
        path: 'bozuk.json',
        data: { id: 's1c01', title: 'x', startDay: 1, startNode: 'a', nodes: { a: { id: 'a', text: 'a', choices: [null], branches: [5], next: 'a' }, b: 3 } },
      },
    ];
    const { errors } = messages(files);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.some((e) => e.startsWith('Tanınmayan içerik dosyası'))).toBe(true);
  });

  it('bilinmeyen konuşmacı ve arka planı yakalar', () => {
    const files = mutate(([c1]) => {
      c1.nodes.c01_win.speaker = 'hayalet';
      c1.nodes.c01_win.background = 'mars';
    });
    const r = validateContent(files, { backgroundKeys: ['door'] });
    const errors = r.errors.map((e) => e.message);
    expect(errors).toContain("Bilinmeyen konuşmacı: hayalet (characters.json'a ekle)");
    expect(errors).toContain('Bilinmeyen arka plan: mars');
    expect(validateContent(testFiles(), { backgroundKeys: ['door'] }).errors).toEqual([]);
  });

  it('Hub olaylarını ve defter açılma koşullarını denetler', () => {
    const files: ContentFile[] = [
      ...testFiles(),
      {
        path: 'hub_events.json',
        data: {
          hubEvents: [
            { id: 'a', action: 'info', title: 'A', text: 'a', effects: [{ type: 'stat', key: 'para', add: 1 }] },
            { id: 'a', action: 'tv', title: 'B', text: 'b', speaker: 'hayalet' },
            { id: 'c', action: 'radio', title: 'C', text: 'c', conditions: [{ type: 'flag', key: 'deal_with_kenan' }] },
          ],
        },
      },
    ];
    const errors = validateContent(files).errors.map((e) => e.message);
    expect(errors).toContain('Geçersiz stat anahtarı: para');
    expect(errors).toContain("Yinelenen Hub olayı id'si: a");
    expect(errors).toContain('Geçersiz Hub aksiyonu: tv');
    expect(errors).toContain('Bilinmeyen konuşmacı: hayalet');
  });

  it('görsel alanları (ifade, sunum, caption, kapak) denetler', () => {
    const { errors, warnings } = messages(
      mutate(([c1]) => {
        c1.cover = 'moon' as never;
        c1.nodes.c01_start.expression = 'smug' as never;
        c1.nodes.c01_win.expression = 'angry';
        c1.nodes.c01_meh.presentation = 'hologram' as never;
        c1.nodes.c01_lose.presentation = 'phone';
        c1.nodes.c01_end.caption = 'yalnız';
      }),
    );
    expect(errors).toContain('Geçersiz kapak: moon');
    expect(errors).toContain('Geçersiz ifade: smug');
    expect(errors).toContain('Geçersiz sunum: hologram');
    expect(errors).toContain('"phone" sunumu caption ister.');
    expect(warnings).toContain('İfade verilmiş ama konuşmacı yok.');
    expect(warnings).toContain('caption var ama presentation yok.');
  });

  it('boş içerikte hata vermez', () => {
    expect(messages([]).errors).toEqual([]);
  });

  it('tek düğümlü chapter yardımcı fonksiyonu geçerli üretir', () => {
    const r = validateContent([{ path: 'a.json', data: chapter('s1c05', 13, [{ id: 'x', text: 'x', cliffhanger: true, goto: 'hub' }]) }]);
    expect(r.errors).toEqual([]);
    expect(r.warnings).toEqual([]);
  });
});
