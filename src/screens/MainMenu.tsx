import { motion } from 'framer-motion';
import { CityBackdrop } from '../components/CityBackdrop';
import { MenuButton } from '../components/MenuButton';
import { useGameStore } from '../state/gameStore';
import { versionLabel } from '../utils/version';
import './MainMenu.css';

export function MainMenu() {
  const navigate = useGameStore((s) => s.navigate);
  const hasSave = useGameStore((s) => s.autosave !== null);

  return (
    <div className="screen main-menu no-touch">
      <CityBackdrop />

      <motion.div
        className="main-menu__title"
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.9, ease: 'easeOut' }}
      >
        <h1>
          Kara <span>Defter</span>
        </h1>
        <p>Otuz gün. Bir borç. Geleceği yazan bir defter.</p>
      </motion.div>

      <motion.nav
        className="main-menu__actions"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.4, ease: 'easeOut' }}
      >
        <MenuButton variant="primary" disabled={!hasSave} onClick={() => navigate('story')}>
          Devam Et
        </MenuButton>
        <MenuButton variant={hasSave ? 'secondary' : 'primary'} onClick={() => navigate('story')}>
          Yeni Oyun
        </MenuButton>
        <MenuButton onClick={() => navigate('chapters')}>Bölümler</MenuButton>
        <MenuButton onClick={() => navigate('settings')}>Ayarlar</MenuButton>
      </motion.nav>

      <div className="main-menu__version">{versionLabel()}</div>
    </div>
  );
}
