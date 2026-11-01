import { motion } from 'framer-motion';
import { useState } from 'react';
import { MenuButton } from '../components/MenuButton';
import { story } from '../content/story';
import { hubActions, hubSummary, type HubActionId } from '../engine/hub';
import type { GameState } from '../engine/types';
import { MiniGameHost } from '../minigames/MiniGameHost';
import { useGameStore } from '../state/gameStore';
import { formatMoney } from '../utils/format';
import './HubScreen.css';

const ACTION_TEXT: Record<HubActionId, { title: string; note: string; icon: string }> = {
  work: { title: 'Limanda çalış', note: 'Yük yerleştir, para kazan', icon: '⚓' },
  nightShift: { title: 'Gece vardiyası', note: '3 kat para · Dikkat +6', icon: '☾' },
  info: { title: 'Bilgi topla', note: 'Mahallede kulak kabart', icon: '◎' },
  notebook: { title: 'Defteri incele', note: 'Yeni bir isim, yeni bir not', icon: '✎' },
  pay: { title: "Kenan'a öde", note: 'Enerji harcamaz', icon: '₺' },
  rest: { title: 'Dinlen', note: 'Tüm enerji · Dikkat −10', icon: '☁' },
  radio: { title: 'Radyoyu dinle', note: 'Gece, günde bir kez', icon: '≋' },
};

/** Limanda iş zorluğu günlere göre artar. */
function workDifficulty(day: number, night: boolean): 1 | 2 | 3 | 4 | 5 {
  const d = Math.min(4, 1 + Math.floor((day - 4) / 6)) + (night ? 1 : 0);
  return Math.max(1, Math.min(5, d)) as 1 | 2 | 3 | 4 | 5;
}

/** Bölümler arası serbest günler (5.2). Hikaye ekranının içinde, durum çubuğunun altında gösterilir. */
export function HubView({ game }: { game: GameState }) {
  const actions = hubActions(story, game);
  const { nextChapter, daysUntilChapter } = hubSummary(story, game);
  const store = useGameStore.getState();
  const [work, setWork] = useState<null | { night: boolean }>(null);
  const [paying, setPaying] = useState(false);

  const run = (id: HubActionId) => {
    switch (id) {
      case 'work':
        return setWork({ night: false });
      case 'nightShift':
        return setWork({ night: true });
      case 'info':
        return store.hubInfo();
      case 'notebook':
        return store.hubNotebook();
      case 'pay':
        return setPaying(true);
      case 'rest':
        return store.hubRest();
      case 'radio':
        return store.hubRadio();
    }
  };

  const { energy, day, money, debt } = game.stats;
  const maxPay = Math.min(money, debt);

  return (
    <div className="hub">
      <div className="hub__head">
        <div>
          <span className="hub__label">Gün Merkezi</span>
          <h2 className="hub__title">Gün {day}</h2>
        </div>
        <div className="hub__energy" aria-label={`Enerji ${energy}/3`}>
          {[0, 1, 2].map((i) => (
            <span key={i} className={i < energy ? 'is-on' : ''} />
          ))}
        </div>
      </div>
      {nextChapter && (
        <p className="hub__next">
          {daysUntilChapter === 1 ? 'Yarın' : `${daysUntilChapter} gün sonra`}: <strong>{nextChapter.title}</strong>
        </p>
      )}

      <div className="hub__grid scroll">
        {actions.map((a, i) => (
          <motion.button
            key={a.id}
            type="button"
            className={`hub__card hub__card--${a.id}`}
            disabled={!a.available}
            onClick={() => run(a.id)}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.03 }}
          >
            <span className="hub__icon" aria-hidden="true">
              {ACTION_TEXT[a.id].icon}
            </span>
            <span className="hub__card-title">{ACTION_TEXT[a.id].title}</span>
            <span className="hub__card-note">{a.available ? ACTION_TEXT[a.id].note : a.reason}</span>
            {a.energy > 0 && a.id !== 'rest' && <span className="hub__cost">{a.energy}⚡</span>}
          </motion.button>
        ))}
      </div>

      <MenuButton variant={energy === 0 ? 'primary' : 'secondary'} onClick={() => store.hubEndDay()}>
        {daysUntilChapter <= 1 && nextChapter ? 'Günü bitir · bölüm başlar' : 'Günü bitir'}
      </MenuButton>

      {paying && (
        <div className="hub__sheet" onClick={() => setPaying(false)}>
          <div className="hub__sheet-body" onClick={(e) => e.stopPropagation()}>
            <h3>Kenan'a ödeme</h3>
            <p>
              Cebinde {formatMoney(money)}. Kalan borç {formatMoney(debt)}.
            </p>
            {[10000, 50000]
              .filter((v) => v < maxPay)
              .map((v) => (
                <MenuButton
                  key={v}
                  onClick={() => {
                    store.hubPay(v);
                    setPaying(false);
                  }}
                >
                  {formatMoney(v)} öde
                </MenuButton>
              ))}
            <MenuButton
              variant="primary"
              onClick={() => {
                store.hubPay(maxPay);
                setPaying(false);
              }}
            >
              {maxPay === debt ? 'Borcun tamamını öde' : `Hepsini öde (${formatMoney(maxPay)})`}
            </MenuButton>
            <MenuButton onClick={() => setPaying(false)}>Vazgeç</MenuButton>
          </div>
        </div>
      )}

      {work && (
        <MiniGameHost
          type="cargo"
          difficulty={workDifficulty(day, work.night)}
          onComplete={(result, score) => {
            store.hubWork(result, score, work.night);
            setWork(null);
          }}
        />
      )}
    </div>
  );
}
