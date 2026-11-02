import { motion } from 'framer-motion';
import { ScreenHeader } from '../components/ScreenHeader';
import { story } from '../content/story';
import type { GameState } from '../engine/types';
import { useGameStore } from '../state/gameStore';
import './RelationsScreen.css';

/** Sayı yerine etiket (7.1): oyuncu kesin değeri değil, hissi görür. */
export function trustLabel(value: number): { label: string; tone: 'hostile' | 'cold' | 'neutral' | 'warm' | 'loyal' } {
  if (value <= -40) return { label: 'Düşman', tone: 'hostile' };
  if (value < -5) return { label: 'Güvenmiyor', tone: 'cold' };
  if (value <= 10) return { label: 'Temkinli', tone: 'neutral' };
  if (value < 40) return { label: 'Güveniyor', tone: 'warm' };
  return { label: 'Sadık', tone: 'loyal' };
}

/** Karakterle tanışıldı mı? Tanışma bölümü geçildiyse ya da o bölümdeyken ilişki puanı değiştiyse. */
function hasMet(game: GameState, chapterId: string | undefined, value: number): boolean {
  if (!chapterId) return true;
  const order = story.chapters.map((c) => c.id);
  const now = order.indexOf(game.chapterId);
  const at = order.indexOf(chapterId);
  return now > at || game.completedChapters.includes(chapterId) || (now === at && value !== 0);
}

export function RelationsScreen() {
  const game = useGameStore((s) => s.game);
  const people = story.characters.filter((c) => c.relation);

  return (
    <div className="screen relations">
      <ScreenHeader title="İlişkiler" back="story" />
      <div className="relations__list scroll">
        {game &&
          people.map((c, i) => {
            const value = game.relations[c.relation!];
            const met = hasMet(game, c.metIn, value);
            const t = trustLabel(value);
            return (
              <motion.article
                key={c.id}
                className={`person${met ? '' : ' person--unknown'}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <div className="person__avatar" aria-hidden="true">
                  {met ? c.name.charAt(0) : '?'}
                </div>
                <div className="person__body">
                  <div className="person__top">
                    <h2>{met ? c.name : 'Henüz tanışmadın'}</h2>
                    {met && <span className={`person__trust tone-${t.tone}`}>{t.label}</span>}
                  </div>
                  {met && <span className="person__role">{c.role}</span>}
                  {met && <p>{c.bio}</p>}
                  {met && (
                    <div className="person__meter" aria-hidden="true">
                      <span style={{ left: `${(value + 100) / 2}%` }} />
                    </div>
                  )}
                </div>
              </motion.article>
            );
          })}
      </div>
    </div>
  );
}
