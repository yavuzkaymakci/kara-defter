import type { Chapter, Character, HubEvent, NotebookEntry, Story, StoryNode } from './types';

/** İçerik dosyası: yol + ayrıştırılmış JSON. Hem uygulama (Vite glob importu) hem doğrulayıcı (fs) bunu üretir. */
export interface ContentFile {
  path: string;
  data: unknown;
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

export function isChapterData(data: unknown): data is Chapter {
  return isRecord(data) && typeof data.startNode === 'string' && isRecord(data.nodes);
}

export function isNotebookData(data: unknown): data is { entries: NotebookEntry[] } {
  return isRecord(data) && Array.isArray(data.entries);
}

export function isCharactersData(data: unknown): data is { characters: Character[] } {
  return isRecord(data) && Array.isArray(data.characters);
}

export function isHubEventsData(data: unknown): data is { hubEvents: HubEvent[] } {
  return isRecord(data) && Array.isArray(data.hubEvents);
}

export function isScenesData(data: unknown): data is { scenes: Chapter[] } {
  return isRecord(data) && Array.isArray(data.scenes);
}

/**
 * İçerik dosyalarından hikayeyi derler. `nodes` + `startNode` içeren dosyalar bölümdür,
 * `entries` içeren dosyalar defter girişleri, `characters` içerenler karakter listesi, `hubEvents` içerenler
 * Hub olaylarıdır. Bölümler startDay'e, sonra id'ye göre sıralanır.
 */
export function buildStory(files: ContentFile[]): Story {
  const chapters: Chapter[] = [];
  const notebook: NotebookEntry[] = [];
  const characters: Character[] = [];
  const hubEvents: HubEvent[] = [];
  const scenes: Chapter[] = [];
  for (const f of files) {
    if (isChapterData(f.data)) chapters.push(f.data);
    else if (isNotebookData(f.data)) notebook.push(...f.data.entries);
    else if (isCharactersData(f.data)) characters.push(...f.data.characters);
    else if (isHubEventsData(f.data)) hubEvents.push(...f.data.hubEvents);
    else if (isScenesData(f.data)) scenes.push(...f.data.scenes);
  }
  chapters.sort((a, b) => a.startDay - b.startDay || a.id.localeCompare(b.id));
  return { chapters, notebook, characters, hubEvents, scenes };
}

interface StoryIndex {
  nodes: Map<string, StoryNode>;
  chapterOfNode: Map<string, string>;
  chapters: Map<string, Chapter>;
  overflowNodeOfChapter: Map<string, string>;
}

const indexCache = new WeakMap<Story, StoryIndex>();

export const HEAT_OVERFLOW_SUFFIX = '_heat_overflow';

function indexOf(story: Story): StoryIndex {
  let idx = indexCache.get(story);
  if (!idx) {
    idx = { nodes: new Map(), chapterOfNode: new Map(), chapters: new Map(), overflowNodeOfChapter: new Map() };
    for (const ch of story.chapters) {
      idx.chapters.set(ch.id, ch);
      for (const [id, node] of Object.entries(ch.nodes)) {
        idx.nodes.set(id, node);
        idx.chapterOfNode.set(id, ch.id);
        if (id.endsWith(HEAT_OVERFLOW_SUFFIX)) idx.overflowNodeOfChapter.set(ch.id, id);
      }
    }
    // Yan sahnelerin düğümleri bulunabilir ama bir bölüme ait değildir (chapterId değişmez).
    for (const scene of story.scenes ?? []) {
      idx.chapters.set(scene.id, scene);
      for (const [id, node] of Object.entries(scene.nodes)) idx.nodes.set(id, node);
    }
    indexCache.set(story, idx);
  }
  return idx;
}

export function findNode(story: Story, nodeId: string): StoryNode | undefined {
  return indexOf(story).nodes.get(nodeId);
}

export function findChapter(story: Story, chapterId: string): Chapter | undefined {
  return indexOf(story).chapters.get(chapterId);
}

export function chapterOfNode(story: Story, nodeId: string): string | undefined {
  return indexOf(story).chapterOfNode.get(nodeId);
}

/** Bölümün heat_overflow giriş düğümü (id'si `_heat_overflow` ile biten düğüm). */
export function overflowNodeOf(story: Story, chapterId: string): string | undefined {
  return indexOf(story).overflowNodeOfChapter.get(chapterId);
}

export function nextChapterId(story: Story, chapterId: string): string | undefined {
  const i = story.chapters.findIndex((c) => c.id === chapterId);
  return i >= 0 ? story.chapters[i + 1]?.id : undefined;
}
