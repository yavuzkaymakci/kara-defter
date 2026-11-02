import { motion } from 'framer-motion';
import type { StoryNode } from '../engine/types';
import { ink } from './palette';
import { hasPortrait, Portrait } from './Portrait';
import './Presentation.css';

// Sinematik sunumlar (13.5): çizgi roman paneli, telefon, radyo, defter sayfası, manşet.
// Metin, düğümün `caption` alanından gelir.

/** Telefona gelen fotoğraf: limanda, arkadan çekilmiş bir figür. */
function PortPhoto() {
  return (
    <svg viewBox="0 0 160 110" className="pres-phone__img" aria-hidden="true">
      <rect width={160} height={110} fill="#0b0f1a" />
      <rect y={70} width={160} height={40} fill="#060810" />
      <path d="M10 70 L10 20 L18 20 L18 70 M40 20 L-10 20" stroke="#121828" strokeWidth={5} />
      <path d="M118 0 L150 0 L104 110 L64 110 Z" fill={ink.sodium} opacity={0.18} />
      {[30, 52, 74].map((x, i) => (
        <rect key={x} x={x} y={52 - i * 4} width={20} height={18 + i * 4} fill={['#3a4a6b', '#7a3b2e', '#2f5d50'][i]} opacity={0.6} />
      ))}
      <ellipse cx={100} cy={64} rx={8} ry={9} fill="#030406" />
      <path d="M84 110 Q86 74 100 72 Q114 74 116 110 Z" fill="#030406" />
      <rect width={160} height={110} fill="url(#grain)" opacity={0.4} />
    </svg>
  );
}

function Panel({ node }: { node: StoryNode }) {
  const speaker = node.speaker;
  return (
    <div className={`pres-panel mood-${node.mood ?? 'calm'}`}>
      <div className="pres-panel__bg" />
      {hasPortrait(speaker) ? (
        <div className="pres-panel__face">
          <Portrait id={speaker} expression={node.expression} />
        </div>
      ) : (
        <div className="pres-panel__sfx">{node.caption}</div>
      )}
      <div className="pres-halftone" />
      {hasPortrait(speaker) && node.caption && <div className="pres-panel__caption">{node.caption}</div>}
    </div>
  );
}

function Phone({ node }: { node: StoryNode }) {
  // Konuşan biri varsa gelen arama, yoksa fotoğraflı mesaj.
  if (hasPortrait(node.speaker)) {
    return (
      <div className="pres-phone pres-phone--call">
        <div className="pres-phone__notch" />
        <div className="pres-phone__caller">
          <Portrait id={node.speaker} expression={node.expression} />
        </div>
        <strong className="pres-phone__name">{node.caption}</strong>
        <span className="pres-phone__ring">arıyor…</span>
      </div>
    );
  }
  return (
    <div className="pres-phone">
      <div className="pres-phone__notch" />
      <div className="pres-phone__head">
        <span className="pres-phone__avatar">?</span>
        <span>
          <strong>Bilinmeyen numara</strong>
          <small>şimdi</small>
        </span>
      </div>
      <div className="pres-phone__bubble">
        <PortPhoto />
        <p>{node.caption}</p>
      </div>
    </div>
  );
}

function Radio({ node }: { node: StoryNode }) {
  return (
    <div className="pres-radio">
      <div className="pres-radio__lcd">
        <div className="pres-radio__static" />
        <div className="pres-radio__wave">
          {Array.from({ length: 28 }, (_, i) => (
            <span key={i} style={{ animationDelay: `${(i * 131) % 700}ms` }} />
          ))}
        </div>
        <p className="pres-radio__caption">{node.caption}</p>
      </div>
      <div className="pres-radio__knobs">
        <span />
        <span />
      </div>
    </div>
  );
}

function Notebook({ node }: { node: StoryNode }) {
  return (
    <div className="pres-note">
      <p>{node.caption}</p>
    </div>
  );
}

function Headline({ node }: { node: StoryNode }) {
  return (
    <div className="pres-tv">
      <div className="pres-tv__screen">
        <svg viewBox="0 0 200 120" className="pres-tv__anchor" aria-hidden="true">
          <rect width={200} height={120} fill="#0d1428" />
          <rect x={120} y={10} width={70} height={50} fill="#1a2442" />
          <ellipse cx={70} cy={56} rx={18} ry={21} fill="#05070d" />
          <path d="M30 120 Q34 80 70 76 Q106 80 110 120 Z" fill="#05070d" />
        </svg>
        <div className="pres-tv__band">SON DAKİKA</div>
        <div className="pres-tv__title">{node.caption}</div>
        <div className="pres-tv__ticker">
          <span>
            {node.caption} · {node.caption} ·
          </span>
        </div>
      </div>
    </div>
  );
}

/** Düğümün sunum kartı; sahnenin üst kısmında, metin kutusunun üstünde gösterilir. */
export function PresentationView({ node }: { node: StoryNode }) {
  const kind = node.presentation;
  if (!kind) return null;
  return (
    <motion.div
      key={node.id}
      className={`pres pres--${kind}`}
      initial={{ opacity: 0, scale: 0.94, rotate: kind === 'panel' ? -4 : 0 }}
      animate={{ opacity: 1, scale: 1, rotate: kind === 'panel' ? -1.5 : kind === 'notebook' ? 1.5 : 0 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
    >
      <svg width={0} height={0} style={{ position: 'absolute' }} aria-hidden="true">
        <defs>
          <pattern id="grain" width="4" height="4" patternUnits="userSpaceOnUse">
            <rect width="1" height="1" fill="#fff" opacity="0.08" />
          </pattern>
        </defs>
      </svg>
      {kind === 'panel' && <Panel node={node} />}
      {kind === 'phone' && <Phone node={node} />}
      {kind === 'radio' && <Radio node={node} />}
      {kind === 'notebook' && <Notebook node={node} />}
      {kind === 'headline' && <Headline node={node} />}
    </motion.div>
  );
}
