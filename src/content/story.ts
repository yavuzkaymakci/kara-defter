import { buildStory, type ContentFile } from '../engine/story';
import type { Character, Story } from '../engine/types';

// Sezon 1 içeriği build sırasında pakete gömülür (çevrimdışı çalışır).
const modules = import.meta.glob('/content/season1/*.json', { eager: true, import: 'default' });

const files: ContentFile[] = Object.entries(modules).map(([path, data]) => ({ path, data }));

export const story: Story = buildStory(files);

const characterById = new Map<string, Character>(story.characters.map((c) => [c.id, c]));

export function speakerName(id: string | undefined | null): string | null {
  if (!id) return null;
  return characterById.get(id)?.name ?? id;
}
