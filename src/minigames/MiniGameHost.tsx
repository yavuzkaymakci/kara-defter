import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { MenuButton } from '../components/MenuButton';
import type { MiniGameResult, MiniGameType } from '../engine/types';
import { debugEnabled } from '../platform/debug';
import { haptic } from '../platform/haptics';
import { MiniGameCanvas } from './core/MiniGameCanvas';
import type { MiniGame, MiniGameOutcome } from './core/types';
import { MINIGAMES } from './index';
import './MiniGameHost.css';

interface Props {
  type: MiniGameType;
  difficulty: 1 | 2 | 3 | 4 | 5;
  params?: Record<string, unknown>;
  onComplete: (result: MiniGameResult, score: number) => void;
}

type Phase = 'intro' | 'countdown' | 'play' | 'result';

const RESULT_TEXT: Record<MiniGameResult, { title: string; tone: string }> = {
  success: { title: 'Başardın', tone: 'success' },
  partial: { title: 'Yarım yamalak', tone: 'partial' },
  fail: { title: 'Olmadı', tone: 'fail' },
};

/**
 * Ortak mini oyun akışı (6. bölüm): tek cümlelik kural → 3-2-1 → oyun → sonuç.
 * Sonuç her zaman fail / partial / success; oyun bitmez, hikaye dallanır.
 */
export function MiniGameHost({ type, difficulty, params, onComplete }: Props) {
  const def = MINIGAMES[type];
  const [phase, setPhase] = useState<Phase>('intro');
  const [count, setCount] = useState(3);
  const [outcome, setOutcome] = useState<MiniGameOutcome | null>(null);
  const [game, setGame] = useState<MiniGame | null>(null);

  useEffect(() => {
    if (phase !== 'countdown') return;
    haptic('tick');
    if (count === 0) {
      setGame(def.create({ difficulty, params, rand: Math.random }));
      setPhase('play');
      return;
    }
    const t = window.setTimeout(() => setCount((c) => c - 1), 700);
    return () => window.clearTimeout(t);
  }, [phase, count, def, difficulty, params]);

  const finish = (o: MiniGameOutcome) => {
    setOutcome(o);
    setPhase('result');
    haptic(o.result === 'fail' ? 'warning' : 'light');
  };

  return (
    <div className="mg no-touch" onClick={(e) => e.stopPropagation()}>
      <header className="mg__head">
        <span className="mg__title">{def.title}</span>
        <p className="mg__rule">{def.rule(params)}</p>
      </header>

      <div className="mg__stage">
        {phase === 'play' && game && <MiniGameCanvas game={game} onFinish={finish} />}

        <AnimatePresence>
          {phase === 'intro' && (
            <motion.div key="intro" className="mg__overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <MenuButton variant="primary" onClick={() => setPhase('countdown')}>
                Başla
              </MenuButton>
            </motion.div>
          )}
          {phase === 'countdown' && (
            <motion.div
              key={`c${count}`}
              className="mg__count"
              initial={{ opacity: 0, scale: 1.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              {count > 0 ? count : ''}
            </motion.div>
          )}
          {phase === 'result' && outcome && (
            <motion.div
              key="result"
              className={`mg__overlay mg__result mg__result--${RESULT_TEXT[outcome.result].tone}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <h2>{RESULT_TEXT[outcome.result].title}</h2>
              <p>Puan: {outcome.score}</p>
              <MenuButton variant="primary" onClick={() => onComplete(outcome.result, outcome.score)}>
                Devam
              </MenuButton>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {debugEnabled && phase !== 'result' && (
        <div className="mg__debug">
          <span>Zorla:</span>
          {(['success', 'partial', 'fail'] as const).map((r) => (
            <button key={r} type="button" onClick={() => finish({ result: r, score: r === 'success' ? 90 : r === 'partial' ? 55 : 10 })}>
              {r}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
