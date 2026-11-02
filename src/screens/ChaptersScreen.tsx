import { useState } from 'react';
import { MenuButton } from '../components/MenuButton';
import { SaveSlotList } from '../components/SaveSlotList';
import { ScreenHeader } from '../components/ScreenHeader';
import { story } from '../content/story';
import { useGameStore } from '../state/gameStore';
import './ChaptersScreen.css';

/** Bölümler: kayıt yuvalarından yükleme ve bölümü başından yeniden oynama (5.5 kontrol noktaları). */
export function ChaptersScreen() {
  const checkpoints = useGameStore((s) => s.checkpoints);
  const replayChapter = useGameStore((s) => s.replayChapter);
  const hasAutosave = useGameStore((s) => s.autosave !== null);
  const navigate = useGameStore((s) => s.navigate);
  const [confirm, setConfirm] = useState<string | null>(null);

  return (
    <div className="screen chapters">
      <ScreenHeader title="Bölümler" />
      <div className="chapters__body scroll">
        <section>
          <h2 className="chapters__h">Kayıt yuvaları</h2>
          <SaveSlotList mode="load" onDone={() => navigate('story')} />
        </section>

        <section>
          <h2 className="chapters__h">Sezon 1</h2>
          <p className="chapters__note">Ulaştığın bölümleri başından yeniden oynayabilirsin. Otomatik kaydın üstüne yazılır.</p>
          <ol className="chapters__list">
            {story.chapters.map((ch, i) => {
              const reached = Boolean(checkpoints[ch.id]);
              const asking = confirm === ch.id;
              return (
                <li key={ch.id} className={reached ? '' : 'is-locked'}>
                  <span className="chapters__num">{i + 1}</span>
                  <span className="chapters__title">
                    {reached ? ch.title : '— — —'}
                    <small>Gün {ch.startDay}</small>
                  </span>
                  {reached &&
                    (asking ? (
                      <MenuButton variant="danger" className="chapters__btn" onClick={() => replayChapter(ch.id)}>
                        Eminim
                      </MenuButton>
                    ) : (
                      <MenuButton className="chapters__btn" onClick={() => (hasAutosave ? setConfirm(ch.id) : replayChapter(ch.id))}>
                        Oyna
                      </MenuButton>
                    ))}
                </li>
              );
            })}
          </ol>
        </section>
      </div>
    </div>
  );
}
