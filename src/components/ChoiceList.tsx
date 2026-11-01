import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import type { VisibleChoice } from '../engine/storyEngine';
import './ChoiceList.css';

interface Props {
  choices: VisibleChoice[];
  onChoose: (choiceId: string) => void;
}

/** Seçenekler belirdikten sonra kısa süre dokunma kabul edilmez; metni geçmek için yapılan hızlı ikinci dokunuş yanlışlıkla seçim yapmasın. */
const ARM_DELAY_MS = 350;

export function ChoiceList({ choices, onChoose }: Props) {
  const [armed, setArmed] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => setArmed(true), ARM_DELAY_MS);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <div className="choices" onClick={(e) => e.stopPropagation()}>
      {choices.map(({ choice, locked }, i) => (
        <motion.button
          key={choice.id}
          type="button"
          className={`choice${locked ? ' is-locked' : ''}${picked === choice.id ? ' is-picked' : ''}`}
          disabled={locked || picked !== null}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: i * 0.06 }}
          onClick={() => {
            if (!armed || locked || picked) return;
            setPicked(choice.id);
            onChoose(choice.id);
          }}
        >
          {locked && (
            <svg className="choice__lock" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor" />
              <path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="2" />
            </svg>
          )}
          <span className="choice__text">{choice.text}</span>
          {locked && choice.lockedHint && <span className="choice__hint">{choice.lockedHint}</span>}
        </motion.button>
      ))}
    </div>
  );
}
