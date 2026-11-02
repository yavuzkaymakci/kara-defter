import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { ScreenHeader } from '../components/ScreenHeader';
import { story } from '../content/story';
import { haptic } from '../platform/haptics';
import { useGameStore } from '../state/gameStore';
import './NotebookScreen.css';

/** Defter (3.3, 7.1): keşfedilen isimler, tarihler, notlar. Açılmamış girişler bulanık. */
export function NotebookScreen() {
  const unlocked = useGameStore((s) => s.game?.notebook ?? []);
  const entries = story.notebook;
  const lastOpened = entries.findIndex((e) => e.id === unlocked[unlocked.length - 1]);
  const [index, setIndex] = useState(Math.max(0, lastOpened));
  const [dir, setDir] = useState(1);

  const go = (delta: number) => {
    const next = Math.min(entries.length - 1, Math.max(0, index + delta));
    if (next === index) return;
    setDir(delta);
    setIndex(next);
    haptic('tick');
  };

  const entry = entries[index];
  const open = entry && unlocked.includes(entry.id);

  return (
    <div className="screen notebook no-touch">
      <ScreenHeader title="Defter" back="story" />
      <p className="notebook__count">
        {unlocked.length} / {entries.length} sayfa açıldı
      </p>

      <div className="notebook__stage">
        <AnimatePresence mode="popLayout" custom={dir} initial={false}>
          {entry && (
            <motion.article
              key={entry.id}
              className={`page${open ? '' : ' page--locked'}`}
              custom={dir}
              initial={{ rotateY: dir > 0 ? 70 : -70, opacity: 0, x: dir > 0 ? 60 : -60 }}
              animate={{ rotateY: 0, opacity: 1, x: 0 }}
              exit={{ rotateY: dir > 0 ? -70 : 70, opacity: 0, x: dir > 0 ? -60 : 60 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.4}
              onDragEnd={(_, info) => {
                if (info.offset.x < -50) go(1);
                else if (info.offset.x > 50) go(-1);
              }}
            >
              {open ? (
                <>
                  {entry.date && <span className="page__date">{entry.date}</span>}
                  <h2 className="page__title">{entry.title}</h2>
                  <p className="page__text">{entry.text}</p>
                </>
              ) : (
                <>
                  <span className="page__date">— — —</span>
                  <h2 className="page__title page__blur">Silik bir isim</h2>
                  <p className="page__text page__blur">
                    Mürekkep dağılmış, satırlar birbirine girmiş. Bu sayfayı okumak için daha fazlasını bilmelisin.
                  </p>
                </>
              )}
              <span className="page__num">{index + 1}</span>
            </motion.article>
          )}
        </AnimatePresence>
      </div>

      <div className="notebook__nav">
        <button type="button" onClick={() => go(-1)} disabled={index === 0} aria-label="Önceki sayfa">
          ‹
        </button>
        <span>
          {index + 1} / {entries.length}
        </span>
        <button type="button" onClick={() => go(1)} disabled={index === entries.length - 1} aria-label="Sonraki sayfa">
          ›
        </button>
      </div>
    </div>
  );
}
