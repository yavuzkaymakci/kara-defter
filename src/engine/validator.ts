// Hikaye doğrulayıcı (GAME_DESIGN.md 8.5). Saf fonksiyon: içerik dosyalarını alır, hata ve uyarı listesi döndürür.
// JSON şemaya güvenmez; her alanı tek tek denetler ki bozuk içerik çalışma zamanına ulaşmasın.

import { collectFlagKeys } from './conditions';
import { HEAT_OVERFLOW_SUFFIX, isChapterData, isCharactersData, isHubEventsData, isNotebookData, isScenesData, type ContentFile } from './story';
import {
  CAPTION_REQUIRED,
  COMPARE_OPS,
  COVER_KEYS,
  EXPRESSIONS,
  PRESENTATIONS,
  MINIGAME_TYPES,
  RELATION_KEYS,
  RESUME,
  STAT_KEYS,
  type Chapter,
  type Condition,
  type StoryNode,
} from './types';

export type IssueLevel = 'error' | 'warning';

export interface Issue {
  level: IssueLevel;
  file: string;
  /** "s1c01 › c01_door" gibi konum. */
  where: string;
  message: string;
}

export interface ValidationReport {
  errors: Issue[];
  warnings: Issue[];
  chapterCount: number;
  sceneCount: number;
  nodeCount: number;
}

export interface ValidatorOptions {
  /** Kodun (Hub, bölüm geçişleri) yazdığı flag'ler: "okunan ama yazılmayan" uyarısından muaf. */
  codeWrittenFlags?: string[];
  /** Kodun okuduğu flag'ler: "yazılan ama okunmayan" uyarısından muaf. */
  codeReadFlags?: string[];
  /** UI'nın çizebildiği arka plan anahtarları; verilirse bilinmeyen anahtar hata olur. */
  backgroundKeys?: readonly string[];
}

/** Yazım Rehberi (11): seçenek ~50 karakter, ekranda en fazla 3–4 satır. */
export const MAX_CHOICE_TEXT = 50;
export const MAX_NODE_TEXT = 240;

const MOODS = ['calm', 'tense', 'danger', 'mystery'];
const HAPTICS = ['light', 'heavy', 'warning'];
const GOTOS = ['hub', 'chapterEnd'];

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isStr = (v: unknown): v is string => typeof v === 'string' && v.length > 0;

export function validateContent(files: ContentFile[], options: ValidatorOptions = {}): ValidationReport {
  const issues: Issue[] = [];
  const add = (level: IssueLevel, file: string, where: string, message: string) => issues.push({ level, file, where, message });

  // --- Dosyaları ayır -------------------------------------------------------
  const chapters: { file: string; ch: Chapter; scene?: boolean }[] = [];
  const sceneRefs: { file: string; id: string; scene: string }[] = [];
  const notebookIds = new Set<string>();
  const characterIds = new Set<string>();
  /** Koşul/etki denetimi düğümlerden sonra yapılır (flag tabloları o zaman hazır). */
  const deferred: (() => void)[] = [];
  for (const f of files) {
    if (isChapterData(f.data)) {
      chapters.push({ file: f.path, ch: f.data });
    } else if (isScenesData(f.data)) {
      f.data.scenes.forEach((sc: unknown, i) => {
        if (isChapterData(sc)) chapters.push({ file: f.path, ch: sc, scene: true });
        else add('error', f.path, `scenes[${i}]`, 'Yan sahne id, title, startNode ve nodes içermeli.');
      });
    } else if (isCharactersData(f.data)) {
      f.data.characters.forEach((c: unknown, i) => {
        if (!isObj(c) || !isStr(c.id) || !isStr(c.name)) add('error', f.path, `characters[${i}]`, 'Karakter id ve name içermeli.');
        else if (characterIds.has(c.id)) add('error', f.path, `characters[${i}]`, `Yinelenen karakter id'si: ${c.id}`);
        else characterIds.add(c.id);
        if (isObj(c) && c.relation !== undefined && !RELATION_KEYS.includes(c.relation as never)) {
          add('error', f.path, `characters[${i}]`, `Geçersiz relation anahtarı: ${String(c.relation)}`);
        }
      });
    } else if (isNotebookData(f.data)) {
      f.data.entries.forEach((e: unknown, i) => {
        if (!isObj(e) || !isStr(e.id) || !isStr(e.title) || typeof e.text !== 'string') {
          add('error', f.path, `entries[${i}]`, 'Defter girişi id, title ve text içermeli.');
        } else if (notebookIds.has(e.id)) {
          add('error', f.path, `entries[${i}]`, `Yinelenen defter girişi id'si: ${e.id}`);
        } else {
          notebookIds.add(e.id);
          const unlock = e.hubUnlock;
          if (unlock !== undefined) {
            if (!isObj(unlock)) add('error', f.path, `entries[${i}]`, 'hubUnlock bir nesne olmalı.');
            else deferred.push(() => checkConditions(unlock.conditions, f.path, `defter › ${String(e.id)}`));
          }
        }
      });
    } else if (isHubEventsData(f.data)) {
      const ids = new Set<string>();
      f.data.hubEvents.forEach((ev: unknown, i) => {
        const where = `hubEvents[${i}]`;
        if (!isObj(ev) || !isStr(ev.id) || !isStr(ev.title) || !isStr(ev.text)) {
          return add('error', f.path, where, 'Hub olayı id, title ve text içermeli.');
        }
        if (ids.has(ev.id)) add('error', f.path, where, `Yinelenen Hub olayı id'si: ${ev.id}`);
        ids.add(ev.id);
        if (ev.action !== 'info' && ev.action !== 'radio') add('error', f.path, ev.id, `Geçersiz Hub aksiyonu: ${String(ev.action)}`);
        if (ev.weight !== undefined && (!isNum(ev.weight) || ev.weight <= 0)) add('error', f.path, ev.id, 'weight pozitif olmalı.');
        if (ev.text.length > MAX_NODE_TEXT) add('warning', f.path, ev.id, `Metin uzun (${ev.text.length} > ${MAX_NODE_TEXT} karakter).`);
        if (ev.scene !== undefined) sceneRefs.push({ file: f.path, id: ev.id, scene: String(ev.scene) });
        deferred.push(() => {
          const w = `hub › ${String(ev.id)}`;
          if (ev.speaker !== undefined && !characterIds.has(ev.speaker as string)) add('error', f.path, w, `Bilinmeyen konuşmacı: ${String(ev.speaker)}`);
          checkConditions(ev.conditions, f.path, w);
          checkEffects(ev.effects, f.path, w);
        });
      });
    } else {
      add('error', f.path, '', 'Tanınmayan içerik dosyası: bölüm, defter, karakter ya da Hub olayları olmalı.');
    }
  }

  // --- Düğüm dizini ----------------------------------------------------------
  const nodeFile = new Map<string, string>();
  const nodeChapter = new Map<string, string>();
  const allNodes = new Map<string, StoryNode>();
  const chapterIds = new Set<string>();
  for (const { file, ch, scene } of chapters) {
    if (!isStr(ch.id)) add('error', file, '', 'Bölümün id alanı yok.');
    else if (chapterIds.has(ch.id)) add('error', file, ch.id, `Yinelenen bölüm id'si: ${ch.id}`);
    else chapterIds.add(ch.id);
    if (!isStr(ch.title)) add('error', file, ch.id, 'Bölümün title alanı yok.');
    if (!scene && (!isNum(ch.startDay) || ch.startDay < 1 || ch.startDay > 30)) add('error', file, ch.id, 'startDay 1–30 arasında olmalı.');
    if (ch.cover !== undefined && !COVER_KEYS.includes(ch.cover)) add('error', file, ch.id, `Geçersiz kapak: ${String(ch.cover)}`);

    for (const [key, node] of Object.entries(ch.nodes)) {
      if (!isObj(node)) {
        add('error', file, `${ch.id} › ${key}`, 'Düğüm bir nesne olmalı.');
        continue;
      }
      if (node.id !== key) add('error', file, `${ch.id} › ${key}`, `Düğüm anahtarı ile id farklı: "${key}" ≠ "${String(node.id)}"`);
      if (allNodes.has(key)) add('error', file, `${ch.id} › ${key}`, `Yinelenen düğüm id'si (${nodeFile.get(key)} içinde de var).`);
      allNodes.set(key, node);
      nodeFile.set(key, file);
      nodeChapter.set(key, ch.id);
    }
    if (!allNodes.has(ch.startNode) || nodeChapter.get(ch.startNode) !== ch.id) {
      add('error', file, ch.id, `startNode bu bölümde yok: ${ch.startNode}`);
    }
  }

  const flagsWritten = new Map<string, string>(); // anahtar → ilk yazıldığı yer
  const flagsRead = new Map<string, string>();

  // --- Koşul ve etki denetimi ------------------------------------------------
  function checkConditions(conds: unknown, file: string, where: string) {
    if (conds === undefined) return;
    if (!Array.isArray(conds)) {
      add('error', file, where, 'Koşullar bir dizi olmalı.');
      return;
    }
    for (const c of conds) checkCondition(c, file, where);
    for (const key of collectFlagKeys(conds as Condition[])) if (!flagsRead.has(key)) flagsRead.set(key, where);
  }

  function checkCondition(c: unknown, file: string, where: string) {
    if (!isObj(c)) return add('error', file, where, 'Koşul bir nesne olmalı.');
    switch (c.type) {
      case 'stat':
      case 'relation': {
        const keys: readonly string[] = c.type === 'stat' ? STAT_KEYS : RELATION_KEYS;
        if (!keys.includes(c.key as string)) add('error', file, where, `Geçersiz ${c.type} anahtarı: ${String(c.key)}`);
        if (!COMPARE_OPS.includes(c.op as never)) add('error', file, where, `Geçersiz karşılaştırma: ${String(c.op)}`);
        if (!isNum(c.value)) add('error', file, where, `${c.type} koşulunda value sayı olmalı.`);
        return;
      }
      case 'flag':
        if (!isStr(c.key)) add('error', file, where, 'Flag koşulunda key yok.');
        if (c.exists !== undefined && typeof c.exists !== 'boolean') add('error', file, where, 'exists true/false olmalı.');
        return;
      case 'all':
      case 'any':
        if (!Array.isArray(c.conditions)) return add('error', file, where, `${c.type} koşulu conditions dizisi içermeli.`);
        for (const sub of c.conditions) checkCondition(sub, file, where);
        return;
      case 'not':
        return checkCondition(c.condition, file, where);
      default:
        add('error', file, where, `Geçersiz koşul tipi: ${String(c.type)}`);
    }
  }

  function checkEffects(effects: unknown, file: string, where: string) {
    if (effects === undefined) return;
    if (!Array.isArray(effects)) return add('error', file, where, 'Etkiler bir dizi olmalı.');
    for (const e of effects) checkEffect(e, file, where);
  }

  function checkEffect(e: unknown, file: string, where: string) {
    if (!isObj(e)) return add('error', file, where, 'Etki bir nesne olmalı.');
    switch (e.type) {
      case 'stat':
        if (!STAT_KEYS.includes(e.key as never)) add('error', file, where, `Geçersiz stat anahtarı: ${String(e.key)}`);
        if (e.add === undefined && e.set === undefined) add('error', file, where, 'Stat etkisi add ya da set içermeli.');
        if ((e.add !== undefined && !isNum(e.add)) || (e.set !== undefined && !isNum(e.set))) add('error', file, where, 'add/set sayı olmalı.');
        return;
      case 'relation':
        if (!RELATION_KEYS.includes(e.key as never)) add('error', file, where, `Geçersiz relation anahtarı: ${String(e.key)}`);
        if (!isNum(e.add)) add('error', file, where, 'Relation etkisinde add sayı olmalı.');
        return;
      case 'flag':
        if (!isStr(e.key)) return add('error', file, where, 'Flag etkisinde key yok.');
        if (!['string', 'number', 'boolean'].includes(typeof e.value)) add('error', file, where, `Flag değeri geçersiz: ${e.key}`);
        if (!flagsWritten.has(e.key)) flagsWritten.set(e.key, where);
        return;
      case 'notebook':
        if (!isStr(e.entryId)) add('error', file, where, 'Notebook etkisinde entryId yok.');
        else if (!notebookIds.has(e.entryId)) add('error', file, where, `Defterde böyle bir giriş yok: ${e.entryId}`);
        return;
      case 'remember':
        if (!isStr(e.text)) add('error', file, where, 'Remember etkisinde text yok.');
        return;
      case 'advanceDay':
        if (!isNum(e.days) || !Number.isInteger(e.days) || e.days < 1) add('error', file, where, 'advanceDay.days pozitif tam sayı olmalı.');
        return;
      case 'haptic':
        if (!HAPTICS.includes(e.style as string)) add('error', file, where, `Geçersiz haptic stili: ${String(e.style)}`);
        return;
      default:
        add('error', file, where, `Geçersiz etki tipi: ${String(e.type)}`);
    }
  }

  function checkTarget(target: unknown, file: string, where: string, label: string) {
    if (!isStr(target)) return add('error', file, where, `${label} boş.`);
    if (target !== RESUME && !allNodes.has(target)) add('error', file, where, `${label} var olmayan düğüme gidiyor: ${target}`);
  }

  // --- Düğüm denetimi --------------------------------------------------------
  const edges = new Map<string, string[]>();
  const usesResume = new Set<string>();

  for (const { file, ch, scene } of chapters) {
    let hasCliffhanger = false;
    let overflowCount = 0;

    for (const [id, node] of Object.entries(ch.nodes)) {
      if (!isObj(node)) continue;
      const where = `${ch.id} › ${id}`;
      const out: string[] = [];
      const target = (t: unknown, label: string) => {
        checkTarget(t, file, where, label);
        if (t === RESUME) usesResume.add(id);
        else if (isStr(t)) out.push(t);
      };

      if (typeof node.text !== 'string' || node.text.trim() === '') add('error', file, where, 'Düğüm metni boş.');
      else if (node.text.length > MAX_NODE_TEXT) add('warning', file, where, `Metin uzun (${node.text.length} > ${MAX_NODE_TEXT} karakter); düğümü böl.`);
      if (node.mood !== undefined && !MOODS.includes(node.mood)) add('error', file, where, `Geçersiz mood: ${node.mood}`);
      if (node.speaker !== undefined && node.speaker !== null && !characterIds.has(node.speaker)) {
        add('error', file, where, `Bilinmeyen konuşmacı: ${node.speaker} (characters.json'a ekle)`);
      }
      if (node.background !== undefined && options.backgroundKeys && !options.backgroundKeys.includes(node.background)) {
        add('error', file, where, `Bilinmeyen arka plan: ${node.background}`);
      }
      if (node.expression !== undefined) {
        if (!EXPRESSIONS.includes(node.expression)) add('error', file, where, `Geçersiz ifade: ${String(node.expression)}`);
        else if (!node.speaker) add('warning', file, where, 'İfade verilmiş ama konuşmacı yok.');
      }
      if (node.presentation !== undefined && !PRESENTATIONS.includes(node.presentation)) {
        add('error', file, where, `Geçersiz sunum: ${String(node.presentation)}`);
      }
      if (node.caption !== undefined && typeof node.caption !== 'string') add('error', file, where, 'caption metin olmalı.');
      if (node.presentation && CAPTION_REQUIRED.includes(node.presentation) && !isStr(node.caption)) {
        add('error', file, where, `"${node.presentation}" sunumu caption ister.`);
      }
      if (node.caption !== undefined && !node.presentation) add('warning', file, where, 'caption var ama presentation yok.');
      if (node.cliffhanger) hasCliffhanger = true;

      checkEffects(node.onEnter, file, `${where} › onEnter`);

      node.textVariants?.forEach((v, i) => {
        if (!isObj(v)) return add('error', file, where, `textVariants[${i}] bir nesne olmalı.`);
        checkConditions(v.conditions, file, `${where} › textVariants[${i}]`);
        if (typeof v.text !== 'string' || v.text.trim() === '') add('error', file, where, `textVariants[${i}] metni boş.`);
        else if (v.text.length > MAX_NODE_TEXT) add('warning', file, where, `textVariants[${i}] uzun (${v.text.length} karakter).`);
      });

      // Seçimler
      const choiceIds = new Set<string>();
      if (node.choices !== undefined && !Array.isArray(node.choices)) add('error', file, where, 'choices bir dizi olmalı.');
      for (const c of Array.isArray(node.choices) ? node.choices : []) {
        if (!isObj(c)) {
          add('error', file, where, 'Seçenek bir nesne olmalı.');
          continue;
        }
        const cw = `${where} › ${c.id}`;
        if (!isStr(c.id)) add('error', file, where, 'Seçeneğin id alanı yok.');
        else if (choiceIds.has(c.id)) add('error', file, where, `Yinelenen seçenek id'si: ${c.id}`);
        else choiceIds.add(c.id);
        if (!isStr(c.text)) add('error', file, cw, 'Seçenek metni boş.');
        else if (c.text.length > MAX_CHOICE_TEXT) add('warning', file, cw, `Seçenek metni uzun (${c.text.length} > ${MAX_CHOICE_TEXT}).`);
        checkConditions(c.conditions, file, cw);
        checkEffects(c.effects, file, cw);
        target(c.next, `Seçenek "${c.id}" next`);
      }

      // Zamanlayıcı
      if (node.timer !== undefined) {
        if (!isNum(node.timer.seconds) || node.timer.seconds <= 0) add('error', file, where, 'timer.seconds pozitif olmalı.');
        if (!choiceIds.has(node.timer.timeoutChoiceId)) {
          add('error', file, where, `timer.timeoutChoiceId seçenekler arasında yok: ${node.timer.timeoutChoiceId}`);
        }
      }

      // Mini oyun
      const mg = node.minigame;
      if (mg !== undefined) {
        if (!MINIGAME_TYPES.includes(mg.type)) add('error', file, where, `Geçersiz mini oyun tipi: ${String(mg.type)}`);
        if (![1, 2, 3, 4, 5].includes(mg.difficulty)) add('error', file, where, 'Mini oyun difficulty 1–5 arası tam sayı olmalı.');
        if (!isObj(mg.outcomes)) add('error', file, where, 'Mini oyunda outcomes yok.');
        else for (const r of ['success', 'partial', 'fail'] as const) target(mg.outcomes[r], `outcomes.${r}`);
        checkConditions(mg.skipIf, file, `${where} › skipIf`);
        if (mg.skipIf?.length && mg.skipTo === undefined) add('error', file, where, 'skipIf var ama skipTo yok.');
        if (mg.skipTo !== undefined) target(mg.skipTo, 'skipTo');
        if (node.choices?.length) add('error', file, where, 'Bir düğümde hem seçim hem mini oyun olamaz.');
      }

      // Otomatik geçişler
      if (node.next !== undefined) target(node.next, 'next');
      if (node.goto !== undefined && !GOTOS.includes(node.goto)) add('error', file, where, `Geçersiz goto: ${node.goto}`);
      let catchAll = false;
      node.branches?.forEach((b, i) => {
        if (!isObj(b)) return add('error', file, where, `branches[${i}] bir nesne olmalı.`);
        checkConditions(b.conditions, file, `${where} › branches[${i}]`);
        target(b.next, `branches[${i}].next`);
        if (!b.conditions?.length) catchAll = true;
      });

      // Çıkış
      const hasExit = Boolean(node.choices?.length || node.next || node.goto || mg || catchAll);
      if (!hasExit) {
        add(
          'error',
          file,
          where,
          node.branches?.length
            ? 'Hiçbir dal eşleşmezse düğümün çıkışı yok (koşulsuz son dal, next ya da goto ekle).'
            : 'Düğümün çıkışı yok (seçim, next, goto ya da mini oyun gerekli).',
        );
      }
      if (node.choices?.length && (node.next || node.goto)) add('warning', file, where, 'Seçimli düğümde next/goto kullanılmaz.');

      // heat_overflow sahnesi heat'i düşürmeli, yoksa dönüşte hemen yeniden tetiklenir.
      if (id.endsWith(HEAT_OVERFLOW_SUFFIX)) {
        overflowCount++;
        const lowers = (node.onEnter ?? []).some(
          (e) => e.type === 'stat' && e.key === 'heat' && ((e.set !== undefined && e.set < 100) || (e.add ?? 0) < 0),
        );
        if (!lowers) add('error', file, where, 'heat_overflow düğümü onEnter içinde heat değerini düşürmeli.');
      }

      edges.set(id, out);
    }

    if (!hasCliffhanger && !scene) add('warning', file, ch.id, 'Bölümde cliffhanger: true olan düğüm yok.');
    if (overflowCount > 1) add('error', file, ch.id, `Bölümde birden fazla ${HEAT_OVERFLOW_SUFFIX} düğümü var.`);
  }

  for (const check of deferred) check();
  for (const ref of sceneRefs) {
    if (!chapters.some((c) => c.scene && c.ch.id === ref.scene)) add('error', ref.file, ref.id, `Böyle bir yan sahne yok: ${ref.scene}`);
  }

  // --- Ulaşılabilirlik -------------------------------------------------------
  const reach = (roots: string[]) => {
    const seen = new Set<string>();
    const stack = roots.filter((r) => allNodes.has(r));
    while (stack.length) {
      const id = stack.pop()!;
      if (seen.has(id)) continue;
      seen.add(id);
      for (const n of edges.get(id) ?? []) if (!seen.has(n)) stack.push(n);
    }
    return seen;
  };

  const overflowRoots = [...allNodes.keys()].filter((id) => id.endsWith(HEAT_OVERFLOW_SUFFIX));
  const reachable = reach([...chapters.map((c) => c.ch.startNode), ...overflowRoots]);
  for (const id of allNodes.keys()) {
    if (!reachable.has(id)) add('error', nodeFile.get(id)!, `${nodeChapter.get(id)} › ${id}`, 'Yetim düğüm: hiçbir yerden ulaşılamıyor.');
  }

  const overflowChain = reach(overflowRoots);
  for (const id of usesResume) {
    if (!overflowChain.has(id)) {
      add('error', nodeFile.get(id)!, `${nodeChapter.get(id)} › ${id}`, `${RESUME} yalnızca heat_overflow sahnesinde kullanılabilir.`);
    }
  }

  // --- Flag tutarlılığı (uyarı) ----------------------------------------------
  const codeWritten = new Set(options.codeWrittenFlags ?? []);
  const codeRead = new Set(options.codeReadFlags ?? []);
  const locate = (where: string) => nodeFile.get(where.split(' › ')[1] ?? '') ?? (where.startsWith('hub') ? 'hub_events.json' : '');
  for (const [key, where] of flagsWritten) {
    if (!flagsRead.has(key) && !codeRead.has(key)) add('warning', locate(where), where, `Flag yazılıyor ama hiç okunmuyor: ${key}`);
  }
  for (const [key, where] of flagsRead) {
    if (!flagsWritten.has(key) && !codeWritten.has(key)) add('warning', locate(where), where, `Flag okunuyor ama hiç yazılmıyor: ${key}`);
  }

  return {
    errors: issues.filter((i) => i.level === 'error'),
    warnings: issues.filter((i) => i.level === 'warning'),
    chapterCount: chapters.filter((c) => !c.scene).length,
    sceneCount: chapters.filter((c) => c.scene).length,
    nodeCount: allNodes.size,
  };
}
