import { useState } from 'react';
import { story } from '../content/story';
import { useGameStore } from '../state/gameStore';
import { MenuButton } from './MenuButton';
import { SaveSlotList } from './SaveSlotList';
import { Sheet } from './Sheet';

/** Oyun içi menü: defter, ilişkiler, kayıt yuvaları, ana menü. */
export function GameMenu({ onClose }: { onClose: () => void }) {
  const navigate = useGameStore((s) => s.navigate);
  const pages = useGameStore((s) => s.game?.notebook.length ?? 0);
  const [saving, setSaving] = useState(false);

  if (saving) {
    return (
      <Sheet title="Kaydet" onClose={onClose}>
        <p className="sheet__note">Oyun her adımda kendiliğinden kaydedilir. Yuvalar, bir anı saklamak için.</p>
        <SaveSlotList mode="save" />
        <MenuButton onClick={() => setSaving(false)}>Geri</MenuButton>
      </Sheet>
    );
  }

  return (
    <Sheet title="Menü" onClose={onClose}>
      <MenuButton variant="primary" onClick={onClose}>
        Devam
      </MenuButton>
      <MenuButton onClick={() => navigate('notebook')}>
        Defter · {pages}/{story.notebook.length} sayfa
      </MenuButton>
      <MenuButton onClick={() => navigate('relations')}>İlişkiler</MenuButton>
      <MenuButton onClick={() => setSaving(true)}>Kaydet</MenuButton>
      <MenuButton onClick={() => navigate('menu')}>Ana menü</MenuButton>
    </Sheet>
  );
}
