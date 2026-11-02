import { motion } from 'framer-motion';
import { useEffect, type ReactNode } from 'react';
import type { CoverKey } from '../engine/types';
import { ink } from './palette';
import './ChapterCover.css';

// Bölüm kapak kartı (13.6): numara, ad ve tek bir sembolik illüstrasyon.

const A = ink.sodium;
const S = '#0a0a0c';

const SYMBOLS: Record<CoverKey, ReactNode> = {
  door: (
    <g>
      <rect x={60} y={20} width={80} height={150} fill={S} stroke={A} strokeWidth={3} />
      <path d="M60 20 L100 34 L100 182 L60 170 Z" fill="#1d1620" />
      <path d="M100 34 L160 170 L100 182 Z" fill={A} opacity={0.35} />
      <circle cx={92} cy={104} r={3} fill={A} />
      {[110, 132, 150].map((x, i) => (
        <g key={x} fill={S}>
          <ellipse cx={x} cy={128 - i * 2} rx={6} ry={7} />
          <rect x={x - 9} y={136 - i * 2} width={18} height={36} rx={6} />
        </g>
      ))}
    </g>
  ),
  notebook: (
    <g>
      <rect x={50} y={30} width={100} height={140} rx={6} fill="#1d1620" />
      <rect x={50} y={30} width={14} height={140} rx={4} fill={A} />
      <path d="M118 170 L118 196 L126 188 L134 196 L134 170 Z" fill={ink.danger} />
      <text x={104} y={110} textAnchor="middle" fontFamily="Caveat, cursive" fontSize={30} fill={A}>
        Ege
      </text>
    </g>
  ),
  crane: (
    <g fill={A}>
      <rect x={70} y={60} width={8} height={130} />
      <rect x={96} y={60} width={8} height={130} />
      <rect x={20} y={46} width={170} height={8} />
      <path d="M70 60 L87 20 L104 60 Z" />
      <rect x={40} y={54} width={2} height={60} />
      <rect x={30} y={114} width={22} height={14} fill={ink.danger} />
    </g>
  ),
  shadow: (
    <g>
      <rect x={140} y={20} width={5} height={170} fill={S} />
      <path d="M120 24 L160 24 L152 34 L128 34 Z" fill={S} />
      <path d="M132 34 L148 34 L190 190 L90 190 Z" fill={A} opacity={0.3} />
      <ellipse cx={70} cy={110} rx={11} ry={13} fill={S} />
      <path d="M52 170 Q52 124 70 122 Q88 124 88 170 Z" fill={S} />
      <path d="M58 172 L190 196 L180 200 L50 176 Z" fill={S} opacity={0.8} />
    </g>
  ),
  cards: (
    <g>
      {Array.from({ length: 13 }, (_, i) => {
        const a = (i / 13) * Math.PI * 2;
        return <circle key={i} cx={100 + Math.cos(a) * 78} cy={104 + Math.sin(a) * 60} r={7} fill={i === 4 ? 'none' : S} stroke={A} strokeWidth={2} />;
      })}
      <rect x={70} y={70} width={44} height={64} rx={4} fill="#e6e8ee" transform="rotate(-12 92 102)" />
      <rect x={92} y={74} width={44} height={64} rx={4} fill="#e6e8ee" transform="rotate(10 114 106)" />
      <text x={116} y={116} textAnchor="middle" fontFamily="Oswald, sans-serif" fontSize={22} fill={ink.danger} transform="rotate(10 114 106)">
        A
      </text>
    </g>
  ),
  bulb: (
    <g>
      <circle cx={100} cy={86} r={44} fill="#1d1620" stroke={A} strokeWidth={3} />
      <rect x={84} y={128} width={32} height={30} fill={A} />
      <path d="M88 64 L104 88 L94 92 L112 116" stroke={A} strokeWidth={3} fill="none" />
      <path d="M40 30 L60 50 M160 30 L140 50 M30 96 L52 92 M170 96 L148 92" stroke={ink.danger} strokeWidth={3} />
    </g>
  ),
  elevator: (
    <g>
      <rect x={46} y={26} width={108} height={160} fill="#1d1620" stroke={A} strokeWidth={3} />
      <rect x={98} y={26} width={4} height={160} fill={A} />
      <rect x={70} y={4} width={60} height={16} rx={3} fill={S} />
      <text x={100} y={17} textAnchor="middle" fontFamily="Oswald, sans-serif" fontSize={13} fill={ink.danger}>
        17
      </text>
      <ellipse cx={128} cy={96} rx={12} ry={14} fill={S} opacity={0.7} />
      <path d="M108 186 Q110 124 128 120 Q146 124 148 186 Z" fill={S} opacity={0.7} />
    </g>
  ),
  radio: (
    <g>
      <rect x={30} y={70} width={140} height={90} rx={12} fill="#1d1620" />
      <rect x={100} y={84} width={56} height={22} rx={3} fill={A} />
      <circle cx={68} cy={116} r={26} fill={S} />
      <path d="M150 70 L176 20" stroke={A} strokeWidth={3} />
      <path d="M30 40 Q50 20 70 40 T110 40 T150 40" stroke={A} strokeWidth={3} fill="none" />
    </g>
  ),
  photo: (
    <g transform="rotate(-6 100 100)">
      <rect x={48} y={20} width={104} height={130} fill="#e9e2d0" />
      <rect x={56} y={28} width={88} height={88} fill="#2a2430" />
      <circle cx={100} cy={64} r={14} fill="#0e0b10" />
      <path d="M72 116 Q74 84 100 82 Q126 84 128 116 Z" fill="#0e0b10" />
      <text x={100} y={142} textAnchor="middle" fontFamily="Caveat, cursive" fontSize={18} fill="#2a1e14">
        Nevra Kaya
      </text>
    </g>
  ),
};

interface Props {
  number: number;
  title: string;
  day: number;
  cover?: CoverKey;
  onDone: () => void;
}

export function ChapterCover({ number, title, day, cover = 'door', onDone }: Props) {
  useEffect(() => {
    const t = window.setTimeout(onDone, 4200);
    return () => window.clearTimeout(t);
  }, [onDone]);

  return (
    <motion.div
      className="cover"
      onClick={(e) => {
        e.stopPropagation();
        onDone();
      }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="cover__halftone" />
      <motion.span className="cover__num" initial={{ x: -30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.2 }}>
        {String(number).padStart(2, '0')}
      </motion.span>
      <motion.svg
        className="cover__symbol"
        viewBox="0 0 200 200"
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.35, duration: 0.6 }}
        aria-hidden="true"
      >
        {SYMBOLS[cover]}
      </motion.svg>
      <motion.div className="cover__text" initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.6 }}>
        <span className="cover__label">Bölüm {number} · Gün {day}</span>
        <h2 className="cover__title">{title}</h2>
      </motion.div>
      <span className="cover__hint">Dokun</span>
    </motion.div>
  );
}

export function CoverSymbol({ cover }: { cover: CoverKey }) {
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true">
      {SYMBOLS[cover]}
    </svg>
  );
}
