import { motion } from 'framer-motion';
import { useState } from 'react';
import { CityBackdrop } from '../components/CityBackdrop';
import { MenuButton } from '../components/MenuButton';
import { useGameStore } from '../state/gameStore';
import { versionLabel } from '../utils/version';
import './MainMenu.css';

export function MainMenu() {
  const navigate = useGameStore((s) => s.navigate);
  const autosave = useGameStore((s) => s.autosave);
  const newGame = useGameStore((s) => s.newGame);
  const continueGame = useGameStore((s) => s.continueGame);
  const [confirmNew, setConfirmNew] = useState(false);
  const hasSave = autosave !== null;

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
        {confirmNew ? (
          <>
            <p className="main-menu__warn">Kayıtlı oyunun silinecek. Emin misin?</p>
            <MenuButton variant="danger" onClick={newGame}>
              Evet, baştan başla
            </MenuButton>
            <MenuButton onClick={() => setConfirmNew(false)}>Vazgeç</MenuButton>
          </>
        ) : (
          <>
            <MenuButton variant="primary" disabled={!hasSave} onClick={continueGame}>
              {hasSave ? (
                <span className="main-menu__continue">
                  Devam Et<small>{autosave.label}</small>
                </span>
              ) : (
                'Devam Et'
              )}
            </MenuButton>
            <MenuButton variant={hasSave ? 'secondary' : 'primary'} onClick={() => (hasSave ? setConfirmNew(true) : newGame())}>
              Yeni Oyun
            </MenuButton>
            <MenuButton onClick={() => navigate('chapters')}>Bölümler</MenuButton>
            <MenuButton onClick={() => navigate('settings')}>Ayarlar</MenuButton>
          </>
        )}
      </motion.nav>

      <div className="main-menu__version">{versionLabel()}</div>
    </div>
  );
}
