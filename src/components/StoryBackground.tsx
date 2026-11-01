import type { ReactNode } from 'react';
import { getBackground, type PropKind } from '../theme/backgrounds';
import type { StoryNode } from '../engine/types';
import './StoryBackground.css';

// Basit silüetler: 400×600 görünüm kutusunda, metin kutusunun üstünde kalan alana çizilir.
const S = '#06080f'; // silüet rengi
const A = '#F2994A'; // sodyum turuncusu

const props: Record<PropKind, ReactNode> = {
  none: null,
  skyline: (
    <g fill={S}>
      <path d="M0 420 V300 H40 V250 H90 V320 H120 V210 H170 V290 H210 V240 H260 V330 H300 V200 H350 V280 H400 V420 Z" />
    </g>
  ),
  window: (
    <g>
      <rect x="110" y="90" width="180" height="230" fill="none" stroke={S} strokeWidth="14" />
      <line x1="200" y1="90" x2="200" y2="320" stroke={S} strokeWidth="8" />
      <line x1="110" y1="200" x2="290" y2="200" stroke={S} strokeWidth="8" />
      <path d="M118 320 V300 H150 V270 H175 V320 Z M230 320 V285 H255 V250 H282 V320 Z" fill={S} opacity="0.8" />
    </g>
  ),
  door: (
    <g>
      <rect x="125" y="80" width="150" height="340" fill="#0a0d16" stroke={S} strokeWidth="10" />
      <rect x="185" y="140" width="30" height="8" fill={S} />
      {/* Kapıdaki üç adam: ortadaki önde ve iri */}
      <g fill="#04060b">
        <circle cx="152" cy="232" r="19" />
        <path d="M112 420 V300 Q112 262 152 258 Q192 262 192 300 V420 Z" />
        <circle cx="250" cy="232" r="19" />
        <path d="M210 420 V300 Q210 262 250 258 Q290 262 290 300 V420 Z" />
      </g>
      <g fill={S}>
        <circle cx="200" cy="250" r="26" />
        <path d="M140 430 V330 Q140 284 200 280 Q260 284 260 330 V430 Z" />
      </g>
    </g>
  ),
  desk: (
    <g fill={S}>
      <rect x="40" y="300" width="320" height="18" />
      <rect x="60" y="318" width="14" height="110" />
      <rect x="326" y="318" width="14" height="110" />
      <path d="M100 300 L110 230 L150 220 L135 210 L95 225 L88 300 Z" />
      <rect x="220" y="268" width="90" height="32" rx="4" />
      <rect x="236" y="276" width="34" height="16" rx="3" fill={A} opacity="0.35" />
    </g>
  ),
  roof: (
    <g fill={S}>
      <path d="M0 420 V330 L120 300 H260 L400 320 V420 Z" />
      <rect x="300" y="250" width="8" height="70" />
      <path d="M210 300 v-62 q0-12 9-15 a14 14 0 1 1 14 0 q9 3 9 15 v62 Z" />
    </g>
  ),
  lamp: (
    <g fill={S}>
      <rect x="276" y="110" width="9" height="320" />
      <path d="M240 110 H300 L292 122 H248 Z" />
      <ellipse cx="270" cy="124" rx="18" ry="5" fill={A} opacity="0.9" />
      <path d="M0 430 V340 H60 V300 H110 V360 H170 V430 Z" />
    </g>
  ),
  shutter: (
    <g>
      <rect x="70" y="120" width="260" height="300" fill="#0b0e17" stroke={S} strokeWidth="10" />
      {Array.from({ length: 14 }, (_, i) => (
        <line key={i} x1="75" x2="325" y1={140 + i * 20} y2={140 + i * 20} stroke={S} strokeWidth="5" />
      ))}
      <rect x="70" y="90" width="260" height="30" fill={S} />
    </g>
  ),
  crane: (
    <g stroke={S} fill="none">
      <path d="M250 430 V140 H275 V430" strokeWidth="10" />
      <path d="M120 140 H390" strokeWidth="12" />
      <path d="M250 140 L275 95 V140" strokeWidth="8" />
      <path d="M160 140 V250" strokeWidth="3" />
      <rect x="140" y="250" width="44" height="26" fill={S} />
      <path d="M0 430 H400" strokeWidth="18" />
    </g>
  ),
  containers: (
    <g>
      {[
        [20, 300, '#1b2232'],
        [140, 300, '#2a1d1c'],
        [260, 300, '#172030'],
        [80, 220, '#221a1d'],
        [200, 220, '#1a2232'],
      ].map(([x, y, c]) => (
        <g key={`${x}-${y}`}>
          <rect x={x as number} y={y as number} width="118" height="78" fill={c as string} stroke={S} strokeWidth="4" />
          {Array.from({ length: 8 }, (_, i) => (
            <line key={i} x1={(x as number) + 12 + i * 13} x2={(x as number) + 12 + i * 13} y1={(y as number) + 6} y2={(y as number) + 72} stroke={S} strokeWidth="3" />
          ))}
        </g>
      ))}
    </g>
  ),
  table: (
    <g fill={S}>
      <ellipse cx="200" cy="330" rx="180" ry="40" />
      <path d="M200 120 L230 170 H170 Z" fill={A} opacity="0.5" />
      <rect x="198" y="40" width="4" height="80" />
      {[60, 130, 270, 340].map((x) => (
        <path key={x} d={`M${x - 22} 330 v-50 q0-14 10-17 a16 16 0 1 1 24 0 q10 3 10 17 v50 Z`} />
      ))}
    </g>
  ),
  elevator: (
    <g>
      <rect x="60" y="60" width="280" height="380" fill="none" stroke={S} strokeWidth="12" />
      <line x1="200" y1="60" x2="200" y2="440" stroke={S} strokeWidth="6" />
      <rect x="320" y="200" width="14" height="60" fill={S} />
      <circle cx="327" cy="215" r="3" fill={A} />
    </g>
  ),
  ferry: (
    <g fill={S}>
      <path d="M40 330 H360 L330 380 H70 Z" />
      <rect x="110" y="280" width="180" height="50" />
      <rect x="180" y="240" width="22" height="40" />
      {[130, 165, 200, 235, 265].map((x) => (
        <rect key={x} x={x} y="292" width="18" height="12" fill={A} opacity="0.4" />
      ))}
      <rect x="0" y="380" width="400" height="60" opacity="0.6" />
    </g>
  ),
  radio: (
    <g>
      <rect x="90" y="220" width="220" height="130" rx="14" fill="#0e1220" stroke={S} strokeWidth="6" />
      <circle cx="150" cy="285" r="38" fill="none" stroke={S} strokeWidth="6" />
      {Array.from({ length: 6 }, (_, i) => (
        <line key={i} x1="125" x2="175" y1={262 + i * 9} y2={262 + i * 9} stroke={S} strokeWidth="3" />
      ))}
      <rect x="210" y="250" width="80" height="22" rx="4" fill={A} opacity="0.55" />
      <circle cx="250" cy="310" r="14" fill={S} />
      <line x1="290" y1="220" x2="340" y2="130" stroke={S} strokeWidth="4" />
    </g>
  ),
  hospital: (
    <g>
      <rect x="50" y="300" width="300" height="40" fill={S} />
      <rect x="60" y="340" width="10" height="80" fill={S} />
      <rect x="330" y="340" width="10" height="80" fill={S} />
      <rect x="185" y="110" width="30" height="90" fill="#E5484D" opacity="0.35" />
      <rect x="155" y="140" width="90" height="30" fill="#E5484D" opacity="0.35" />
    </g>
  ),
};

interface Props {
  node: StoryNode;
  /** Düğüm değişince yumuşak geçiş için. */
  shake?: boolean;
}

export function StoryBackground({ node, shake }: Props) {
  const bg = getBackground(node.background);
  return (
    <div className={`story-bg mood-${node.mood ?? 'calm'}${shake ? ' is-shaking' : ''}`} aria-hidden="true">
      <div className="story-bg__base" style={{ background: bg.gradient }} />
      {bg.glow && (
        <div
          className="story-bg__glow"
          style={{ background: `radial-gradient(circle at ${bg.glow.x}% ${bg.glow.y}%, ${bg.glow.color} 0%, transparent 55%)` }}
        />
      )}
      <svg className="story-bg__prop" viewBox="0 0 400 600" preserveAspectRatio="xMidYMin meet">
        {props[bg.prop]}
      </svg>
      {bg.rain && <div className="story-bg__rain" />}
      <div className="story-bg__mood" />
      <div className="story-bg__vignette" />
    </div>
  );
}
