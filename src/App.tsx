import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, type ComponentType } from 'react';
import { debugEnabled } from './platform/debug';
import { setHapticsEnabled } from './platform/haptics';
import { DebugPanel } from './screens/DebugPanel';
import { GalleryScreen } from './screens/GalleryScreen';
import { ChaptersScreen } from './screens/ChaptersScreen';
import { MainMenu } from './screens/MainMenu';
import { MiniGameScreen } from './screens/MiniGameScreen';
import { NotebookScreen } from './screens/NotebookScreen';
import { RelationsScreen } from './screens/RelationsScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { StoryScreen } from './screens/StoryScreen';
import { useGameStore, type ScreenId } from './state/gameStore';

const screens: Record<ScreenId, ComponentType> = {
  menu: MainMenu,
  story: StoryScreen,
  hub: StoryScreen, // Hub, hikaye ekranının içinde gösterilir
  notebook: NotebookScreen,
  relations: RelationsScreen,
  minigame: MiniGameScreen,
  chapters: ChaptersScreen,
  settings: SettingsScreen,
  gallery: GalleryScreen,
};

export function App() {
  const screen = useGameStore((s) => s.screen);
  const haptics = useGameStore((s) => s.settings.haptics);
  const reducedEffects = useGameStore((s) => s.settings.reducedEffects);
  const Screen = screens[screen];

  useEffect(() => setHapticsEnabled(haptics), [haptics]);

  return (
    <div className={`app-frame${reducedEffects ? ' fx-reduced' : ''}`}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={screen}
          style={{ position: 'absolute', inset: 0 }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          <Screen />
        </motion.div>
      </AnimatePresence>
      {debugEnabled && <DebugPanel />}
    </div>
  );
}
