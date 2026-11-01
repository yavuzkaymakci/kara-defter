import { AnimatePresence, motion } from 'framer-motion';
import type { ComponentType } from 'react';
import { ChaptersScreen } from './screens/ChaptersScreen';
import { HubScreen } from './screens/HubScreen';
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
  hub: HubScreen,
  notebook: NotebookScreen,
  relations: RelationsScreen,
  minigame: MiniGameScreen,
  chapters: ChaptersScreen,
  settings: SettingsScreen,
};

export function App() {
  const screen = useGameStore((s) => s.screen);
  const Screen = screens[screen];

  return (
    <div className="app-frame">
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
    </div>
  );
}
