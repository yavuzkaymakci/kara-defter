import { AnimatePresence, motion } from 'framer-motion';
import { isInterior, Location } from '../art/Location';
import type { StoryNode } from '../engine/types';
import { toBackgroundKey } from '../theme/backgrounds';
import './StoryBackground.css';

interface Props {
  node: StoryNode;
  /** Zamanlı seçimde ekran titrer. */
  shake?: boolean;
}

/**
 * Sahne: katmanlı mekan + ruh haline göre atmosfer (13.4).
 * calm: hafif yağmur · tense: yoğun yağmur + vinyet · danger: kırmızı ışık + titreme · mystery: sis + ışık titremesi.
 */
export function StoryBackground({ node, shake }: Props) {
  const key = toBackgroundKey(node.background);
  const mood = node.mood ?? 'calm';
  const interior = isInterior(key);
  const blackout = key === 'blackout';
  return (
    <div className={`scene bg-${key} mood-${mood}${interior ? ' is-interior' : ''}${shake ? ' is-shaking' : ''}`} aria-hidden="true">
      <AnimatePresence initial={false}>
        <motion.div
          key={key}
          className="scene__loc"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: blackout ? 0.05 : 0.6 }}
        >
          <Location id={key} />
        </motion.div>
      </AnimatePresence>

      {!blackout && (
        <>
          <div className="atmo-rain atmo-rain--far" />
          <div className="atmo-rain atmo-rain--near" />
        </>
      )}
      <div className="atmo-fog atmo-fog--a" />
      <div className="atmo-fog atmo-fog--b" />
      <div className="atmo-tint" />
      <div className="atmo-flicker" />
      <div className="atmo-vignette" />
      {blackout && <div key={node.id} className="atmo-powercut" />}
    </div>
  );
}
