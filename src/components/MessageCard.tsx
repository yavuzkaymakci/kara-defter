import { motion } from 'framer-motion';
import { hasPortrait, Portrait } from '../art/Portrait';
import { speakerName } from '../content/story';
import { MenuButton } from './MenuButton';
import type { MessageEvent } from './EventToasts';
import './MessageCard.css';

interface Props {
  message: MessageEvent;
  onClose: () => void;
}

/** Hub'da bilgi, radyo, defter, maaş ve baskın sahnelerini gösteren kart. */
export function MessageCard({ message, onClose }: Props) {
  const name = speakerName(message.speaker);
  return (
    <div className="msgcard" onClick={(e) => e.stopPropagation()}>
      {hasPortrait(message.speaker) && (
        <motion.div className="msgcard__portrait" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
          <Portrait id={message.speaker} />
        </motion.div>
      )}
      <motion.div className="msgcard__body" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
        <span className="msgcard__title">{message.title}</span>
        {name && <span className="msgcard__speaker">{name}</span>}
        <p>{message.text}</p>
        <MenuButton variant="primary" onClick={onClose}>
          Tamam
        </MenuButton>
      </motion.div>
    </div>
  );
}
