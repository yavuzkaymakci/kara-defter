import type { ReactNode } from 'react';
import type { BackgroundKey } from '../theme/backgrounds';
import { ink } from './palette';
import './Location.css';

// Mekanlar (13.3): her sahne üç SVG katmanı (uzak / orta / yakın) + ışık katmanı.
// Görünüm kutusu 400×700 (dikey telefon); metin kutusu alt %35'i kapladığı için odak 80–460 arasında.
// Katmanlar ayrı <svg> elemanlarıdır ki CSS transform ile GPU'da kaydırılabilsin (paralaks).

interface Scene {
  base: string;
  far?: ReactNode;
  mid?: ReactNode;
  near?: ReactNode;
  /** Titreyebilen ışık katmanı (lamba konileri, neon). */
  light?: ReactNode;
  interior?: boolean;
}

const W = 400;
const H = 700;

const Rain = ({ x, y, h }: { x: number; y: number; h: number }) => (
  <g stroke={ink.moon} strokeWidth={1} opacity={0.35}>
    {Array.from({ length: 14 }, (_, i) => (
      <line key={i} x1={x + ((i * 37) % 150)} y1={y + ((i * 53) % h)} x2={x + ((i * 37) % 150) - 4} y2={y + ((i * 53) % h) + 18} />
    ))}
  </g>
);

const Cone = ({ x, y, w, h, color, opacity = 0.22 }: { x: number; y: number; w: number; h: number; color: string; opacity?: number }) => (
  <path d={`M${x - 8} ${y} L${x + 8} ${y} L${x + w / 2} ${y + h} L${x - w / 2} ${y + h} Z`} fill={color} opacity={opacity} />
);

const Lamp = ({ x, y, h }: { x: number; y: number; h: number }) => (
  <g>
    <rect x={x - 3} y={y} width={6} height={h} fill="#06070c" />
    <path d={`M${x - 3} ${y} Q${x - 3} ${y - 24} ${x - 30} ${y - 26} L${x - 30} ${y - 22} Q${x - 8} ${y - 20} ${x - 7} ${y}`} fill="#06070c" />
    <rect x={x - 42} y={y - 28} width={24} height={7} rx={2} fill="#06070c" />
    <ellipse cx={x - 30} cy={y - 20} rx={10} ry={3} fill={ink.sodium} />
  </g>
);

function Skyline({ y, color, lights = true, seed = 3 }: { y: number; color: string; lights?: boolean; seed?: number }) {
  const blocks: ReactNode[] = [];
  let x = -10;
  let i = seed;
  while (x < W + 10) {
    const w = 28 + ((i * 53) % 40);
    const h = 60 + ((i * 97) % 150);
    blocks.push(<rect key={`b${i}`} x={x} y={y - h} width={w} height={h + 400} fill={color} />);
    if (lights) {
      for (let k = 0; k < 4; k++) {
        if ((i + k) % 3 === 0) blocks.push(<rect key={`w${i}-${k}`} x={x + 6 + ((k * 9) % (w - 12))} y={y - h + 12 + k * 18} width={4} height={6} fill={ink.sodium} opacity={0.55} />);
      }
    }
    x += w + 2;
    i++;
  }
  return <g>{blocks}</g>;
}

function Crane({ x, y, scale = 1, color, beacon }: { x: number; y: number; scale?: number; color: string; beacon?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} fill={color}>
      <rect x={0} y={0} width={10} height={300} />
      <rect x={40} y={0} width={10} height={300} />
      <rect x={-6} y={-10} width={62} height={14} />
      <path d="M-120 -40 L170 -40 L170 -30 L-120 -30 Z" />
      <path d="M0 -10 L25 -70 L50 -10 Z" />
      <path d="M25 -70 L-120 -40 M25 -70 L170 -40" stroke={color} strokeWidth={3} />
      <rect x={-90} y={-30} width={3} height={90} />
      <rect x={-100} y={60} width={24} height={16} />
      <path d="M0 80 L50 140 M50 80 L0 140 M0 160 L50 220 M50 160 L0 220" stroke={color} strokeWidth={4} />
      {beacon && <circle cx={25} cy={-74} r={4} fill={ink.danger} className="loc-blink" />}
    </g>
  );
}

const CONTAINER_COLORS = ['#3a4a6b', '#7a3b2e', '#2f5d50', '#8a6a2a', '#4b3a63', '#5a2a2a'];

function Containers({ x0, y0, cols, rows, w, h, dim = 1 }: { x0: number; y0: number; cols: number; rows: number; w: number; h: number; dim?: number }) {
  const out: ReactNode[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if ((r * 7 + c * 3) % 5 === 0 && r === 0) continue;
      const x = x0 + c * w;
      const y = y0 - (r + 1) * h;
      const color = CONTAINER_COLORS[(r * 5 + c * 2) % CONTAINER_COLORS.length];
      out.push(
        <g key={`${r}-${c}`} opacity={dim}>
          <rect x={x} y={y} width={w - 2} height={h - 2} fill={color} />
          <rect x={x + (w - 2) * 0.55} y={y} width={(w - 2) * 0.45} height={h - 2} fill={ink.shadow} opacity={0.45} />
          {Array.from({ length: 5 }, (_, i) => (
            <rect key={i} x={x + 4 + i * ((w - 10) / 5)} y={y + 3} width={1.5} height={h - 8} fill="#000" opacity={0.25} />
          ))}
        </g>,
      );
    }
  }
  return <g>{out}</g>;
}

const Figure = ({ x, y, s = 1, color = '#06070c' }: { x: number; y: number; s?: number; color?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill={color}>
    <ellipse cx={0} cy={-62} rx={11} ry={13} />
    <path d="M-24 0 Q-24 -46 0 -48 Q24 -46 24 0 Z" />
  </g>
);

// ---------------------------------------------------------------------------

function home(night: boolean): Scene {
  const wall = night ? '#121829' : '#26314a';
  const glass = night ? '#0f1830' : '#9fb3cc';
  const shaft = night ? ink.moon : '#e8eef8';
  return {
    base: night ? 'linear-gradient(180deg,#0d1222,#070a12)' : 'linear-gradient(180deg,#2b3446,#141a26)',
    interior: true,
    far: (
      <g>
        <rect x={210} y={90} width={170} height={270} fill={glass} />
        {night && <circle cx={330} cy={140} r={22} fill="#dfe8f7" opacity={0.85} />}
        <Skyline y={360} color={night ? '#0a0f1e' : '#6b7a92'} lights={night} seed={5} />
        {night && <Rain x={215} y={95} h={250} />}
      </g>
    ),
    mid: (
      <g>
        <path d={`M0 0 H${W} V${H} H0 Z M210 90 V360 H380 V90 Z`} fill={wall} fillRule="evenodd" />
        <rect x={290} y={90} width={8} height={270} fill={ink.shadow} />
        <rect x={210} y={220} width={170} height={8} fill={ink.shadow} />
        <rect x={200} y={360} width={190} height={12} fill={ink.shadow} />
        <path d="M188 70 Q200 220 186 380 L214 380 Q222 220 210 70 Z" fill={night ? '#1d2236' : '#3a4560'} />
        <rect x={0} y={520} width={W} height={H - 520} fill={night ? '#0b0f1a' : '#1b2233'} />
        <rect x={20} y={150} width={70} height={90} fill={ink.shadow} opacity={0.5} />
        <rect x={26} y={156} width={58} height={78} fill={night ? '#222a40' : '#4a5672'} />
      </g>
    ),
    light: <path d="M210 120 L380 120 L250 700 L-60 700 Z" fill={shaft} opacity={night ? 0.1 : 0.14} />,
    near: (
      <g fill="#06070c">
        <rect x={-10} y={430} width={220} height={16} />
        <rect x={10} y={446} width={12} height={160} />
        <rect x={180} y={446} width={12} height={160} />
        {night ? (
          <g>
            <rect x={60} y={392} width={70} height={38} rx={6} />
            <rect x={72} y={402} width={26} height={12} fill={ink.sodium} opacity={0.5} />
          </g>
        ) : (
          <g>
            <rect x={60} y={404} width={22} height={26} rx={3} />
            <rect x={110} y={404} width={22} height={26} rx={3} />
            <path d="M82 412 q10 2 0 12 M132 412 q10 2 0 12" stroke="#06070c" strokeWidth={3} fill="none" />
          </g>
        )}
      </g>
    ),
  };
}

function port(night: boolean): Scene {
  const steel = night ? '#090c14' : '#3a4152';
  return {
    base: night ? 'linear-gradient(180deg,#05070d,#11162a 60%,#2a1d1c)' : 'linear-gradient(180deg,#6b7486,#3a4252 60%,#232a38)',
    far: (
      <g transform="translate(0 -90)">
        {night && <circle cx={300} cy={190} r={26} fill="#dfe8f7" opacity={0.75} />}
        <rect x={0} y={420} width={W} height={60} fill={night ? '#0b1020' : '#4a5468'} />
        <path d="M30 420 L150 420 L140 400 L60 400 Z M90 400 L96 370 L110 370 L112 400 Z" fill={night ? '#070a12' : '#2c3444'} />
        <Crane x={250} y={180} scale={0.7} color={night ? '#0a0d16' : '#4a5264'} beacon={night} />
      </g>
    ),
    mid: (
      <g transform="translate(0 -90)">
        <Crane x={90} y={230} scale={1} color={steel} beacon={night} />
        <Containers x0={150} y0={560} cols={4} rows={3} w={52} h={36} dim={night ? 0.7 : 1} />
        <rect x={0} y={560} width={W} height={240} fill={night ? '#07090f' : '#1d2230'} />
      </g>
    ),
    light: night ? (
      <g>
        <Cone x={320} y={200} w={220} h={440} color={ink.sodium} opacity={0.18} />
        <ellipse cx={320} cy={198} rx={10} ry={4} fill={ink.sodium} />
      </g>
    ) : undefined,
    near: (
      <g fill="#05060a">
        <path d="M-10 620 Q60 600 120 640 L120 700 L-10 700 Z" />
        <rect x={300} y={560} width={34} height={60} rx={8} />
        <rect x={292} y={552} width={50} height={14} rx={6} />
        <path d="M334 590 Q370 640 410 620" stroke="#05060a" strokeWidth={5} fill="none" />
      </g>
    ),
  };
}

export const SCENES: Record<BackgroundKey, Scene> = {
  black: { base: '#030409' },
  home_night: home(true),
  home_morning: home(false),
  kerem_room: {
    base: 'linear-gradient(180deg,#0c1020,#06080e)',
    interior: true,
    mid: (
      <g>
        <rect width={W} height={H} fill="#141a2a" />
        <g transform="rotate(-6 120 170)">
          <rect x={70} y={110} width={100} height={130} fill="#2a2235" />
          <path d="M70 110 L170 110 L170 150 L140 140 L120 170 L96 150 L70 162 Z" fill="#3a2f48" />
        </g>
        <rect x={250} y={140} width={110} height={150} fill="#0d1428" />
        <rect x={300} y={140} width={6} height={150} fill={ink.shadow} />
        <rect x={0} y={520} width={W} height={180} fill="#0b0f1a" />
        {/* Çekmeceler açık */}
        <rect x={20} y={330} width={120} height={190} fill="#0e1220" />
        <rect x={30} y={350} width={130} height={36} fill="#1a2034" />
        <rect x={26} y={400} width={124} height={36} fill="#151a2c" />
        <rect x={34} y={450} width={136} height={36} fill="#1a2034" />
      </g>
    ),
    light: (
      <g>
        <Cone x={330} y={360} w={200} h={200} color={ink.sodium} opacity={0.25} />
        <rect x={250} y={140} width={110} height={150} fill={ink.moon} opacity={0.08} />
      </g>
    ),
    near: (
      <g fill="#05060a">
        <path d="M180 470 L420 470 L420 700 L170 700 Z" />
        <path d="M190 470 Q300 440 410 470 L410 490 L190 490 Z" fill="#141a2c" />
        <rect x={300} y={340} width={60} height={8} />
        <path d="M330 340 L316 300 L344 296 Z" />
        <circle cx={330} cy={356} r={4} fill={ink.sodium} />
      </g>
    ),
  },
  doorway: {
    base: 'linear-gradient(180deg,#1a1408,#0b0f1a)',
    interior: true,
    far: (
      <g>
        <rect x={110} y={80} width={180} height={520} fill="#3a2c14" />
        <path d="M110 80 L290 80 L240 300 L160 300 Z" fill="#c99a40" opacity={0.25} />
        <rect x={110} y={540} width={180} height={60} fill="#1a1408" />
      </g>
    ),
    mid: (
      <g>
        <Figure x={150} y={560} s={2.2} />
        <Figure x={250} y={560} s={2.2} />
        <Figure x={200} y={600} s={3} color="#030406" />
        <path d="M168 600 Q200 470 232 600" stroke="#c99a40" strokeWidth={2} fill="none" opacity={0.6} />
        <rect x={190} y={470} width={2} height={14} fill="#e8d9b0" transform="rotate(-60 191 477)" />
      </g>
    ),
    near: (
      <g fill="#05060a">
        <path d={`M0 0 H${W} V${H} H0 Z M110 80 V600 H290 V80 Z`} fillRule="evenodd" />
        <path d="M110 80 L40 40 L40 700 L110 600 Z" fill="#0c0f18" />
        <circle cx={60} cy={380} r={5} fill={ink.sodium} opacity={0.6} />
      </g>
    ),
  },
  shop_closed: {
    base: 'linear-gradient(180deg,#05070d,#0f1220 60%,#1c1612)',
    far: <Skyline y={260} color="#0a0e18" seed={11} />,
    mid: (
      <g>
        <rect x={30} y={180} width={330} height={360} fill="#151a26" />
        <rect x={50} y={200} width={290} height={46} fill="#2a241e" />
        <text x={195} y={232} textAnchor="middle" fill="#6a5a46" fontFamily="Oswald, sans-serif" fontSize={22} letterSpacing={4}>
          HASAN USTA · TAMİR
        </text>
        <rect x={60} y={260} width={270} height={240} fill="#3e352e" />
        {Array.from({ length: 15 }, (_, i) => (
          <rect key={i} x={60} y={268 + i * 16} width={270} height={3} fill="#1f1a16" />
        ))}
        <rect x={60} y={260} width={270} height={240} fill="#7a4a2a" opacity={0.12} />
        <rect x={0} y={540} width={W} height={160} fill="#0b0d14" />
      </g>
    ),
    light: (
      <g>
        <Cone x={352} y={170} w={260} h={380} color={ink.sodium} opacity={0.2} />
        <ellipse cx={330} cy={600} rx={90} ry={10} fill={ink.sodium} opacity={0.18} />
      </g>
    ),
    near: (
      <g fill="#05060a">
        <Lamp x={382} y={190} h={520} />
        <rect x={10} y={560} width={40} height={60} rx={4} />
        <rect x={6} y={552} width={48} height={10} rx={3} />
      </g>
    ),
  },
  port_day: port(false),
  port_night: port(true),
  containers: {
    base: 'linear-gradient(180deg,#05070d,#0d1222)',
    far: (
      <g>
        <circle cx={200} cy={90} r={20} fill="#dfe8f7" opacity={0.7} />
        <Containers x0={150} y0={470} cols={2} rows={5} w={50} h={34} dim={0.5} />
        <Figure x={200} y={470} s={0.8} />
      </g>
    ),
    mid: (
      <g transform="translate(0 -60)">
        <Containers x0={10} y0={560} cols={3} rows={7} w={52} h={40} dim={0.85} />
        <Containers x0={244} y0={560} cols={3} rows={7} w={52} h={40} dim={0.85} />
        <rect x={0} y={560} width={W} height={200} fill="#06080e" />
      </g>
    ),
    light: (
      <g>
        <path d="M190 470 L120 700 L280 700 L210 470 Z" fill="#f7e6b0" opacity={0.14} />
        <path d="M150 0 L250 0 L230 560 L170 560 Z" fill={ink.moon} opacity={0.08} />
      </g>
    ),
    near: (
      <g fill="#05060a">
        <rect x={-10} y={160} width={60} height={540} />
        <rect x={360} y={120} width={60} height={580} />
      </g>
    ),
  },
  street_night: {
    base: 'linear-gradient(180deg,#07090f,#10142a 55%,#2a1d1c)',
    far: <Skyline y={300} color="#0b0f1d" seed={7} />,
    mid: (
      <g>
        <path d="M0 120 L120 220 L120 540 L0 620 Z" fill="#121626" />
        <path d="M400 100 L280 220 L280 540 L400 620 Z" fill="#0f1322" />
        <rect x={66} y={300} width={70} height={26} rx={3} fill={ink.neonPink} opacity={0.85} className="loc-neon" />
        <text x={101} y={319} textAnchor="middle" fontFamily="Oswald, sans-serif" fontSize={18} fill="#2a0612">
          OTEL
        </text>
        <rect x={270} y={330} width={64} height={18} fill={ink.neonCyan} opacity={0.75} />
        <path d="M0 620 L120 540 L280 540 L400 620 L400 700 L0 700 Z" fill="#0b0d16" />
      </g>
    ),
    light: (
      <g>
        <Cone x={330} y={240} w={180} h={400} color={ink.sodium} opacity={0.2} />
        <rect x={40} y={560} width={10} height={140} fill={ink.neonPink} opacity={0.25} />
        <rect x={320} y={560} width={8} height={140} fill={ink.neonCyan} opacity={0.2} />
        <rect x={320} y={600} width={60} height={100} fill={ink.sodium} opacity={0.12} />
      </g>
    ),
    near: <Lamp x={356} y={250} h={460} />,
  },
  neighborhood_day: {
    base: 'linear-gradient(180deg,#4a5366,#2a3142)',
    far: <Skyline y={260} color="#5a6478" lights={false} seed={2} />,
    mid: (
      <g>
        {/* Cumbalı eski evler */}
        <rect x={0} y={170} width={180} height={390} fill="#3a3446" />
        <rect x={120} y={230} width={70} height={110} fill="#4a4258" />
        <rect x={30} y={240} width={40} height={60} fill="#1d2232" />
        <rect x={220} y={190} width={180} height={370} fill="#323c4c" />
        <rect x={240} y={390} width={140} height={110} fill="#1a2a24" />
        <rect x={250} y={400} width={120} height={70} fill="#c8e8d4" opacity={0.25} />
        <path d="M210 260 Q300 280 400 250" stroke="#14161c" strokeWidth={1.5} fill="none" />
        <rect x={250} y={262} width={18} height={24} fill="#a85a4a" />
        <rect x={290} y={268} width={22} height={20} fill="#6a8aa8" />
        <rect x={0} y={560} width={W} height={140} fill="#1d2230" />
      </g>
    ),
    light: (
      <g className="loc-neon">
        <rect x={290} y={340} width={50} height={36} rx={4} fill="#14301f" />
        <path d="M309 344 h12 v10 h10 v12 h-10 v10 h-12 v-10 h-10 v-12 h10 Z" fill={ink.neonGreen} />
        <ellipse cx={315} cy={600} rx={70} ry={8} fill={ink.neonGreen} opacity={0.2} />
      </g>
    ),
    near: (
      <g fill="#0b0d14">
        <path d="M-10 640 Q40 600 140 610 L160 650 L160 700 L-10 700 Z" />
      </g>
    ),
  },
  gambling_den: {
    base: 'linear-gradient(180deg,#0a0806,#120d0a)',
    interior: true,
    far: (
      <g>
        <Figure x={70} y={420} s={1.6} color="#0a0806" />
        <Figure x={330} y={420} s={1.6} color="#0a0806" />
        <Figure x={200} y={380} s={1.4} color="#0a0806" />
      </g>
    ),
    mid: (
      <g>
        <ellipse cx={200} cy={470} rx={190} ry={70} fill="#0f3a26" />
        <ellipse cx={200} cy={470} rx={190} ry={70} fill="none" stroke="#3a2414" strokeWidth={14} />
        {[130, 170, 240].map((x, i) => (
          <g key={x}>
            <rect x={x} y={440 - i * 4} width={18} height={14} rx={3} fill={['#d6453d', '#e6e8ee', '#d4a02a'][i]} />
            <rect x={x} y={432 - i * 4} width={18} height={6} rx={3} fill={['#a8322c', '#b8bac6', '#a87a1a'][i]} />
          </g>
        ))}
        <rect x={270} y={470} width={26} height={36} rx={2} fill="#e6e8ee" transform="rotate(12 283 488)" />
        <rect x={244} y={474} width={26} height={36} rx={2} fill="#e6e8ee" transform="rotate(-8 257 492)" />
      </g>
    ),
    light: (
      <g>
        <rect x={198} y={0} width={4} height={150} fill="#05060a" />
        <path d="M170 150 L230 150 L214 130 L186 130 Z" fill="#05060a" />
        <path d="M176 150 L224 150 L380 520 L20 520 Z" fill={ink.sodium} opacity={0.22} />
        <ellipse cx={150} cy={260} rx={70} ry={20} fill="#c8c0b0" opacity={0.06} className="loc-smoke" />
        <ellipse cx={260} cy={320} rx={90} ry={22} fill="#c8c0b0" opacity={0.05} className="loc-smoke" />
      </g>
    ),
    near: (
      <g fill="#050404">
        <path d="M-10 560 Q60 520 140 560 L140 700 L-10 700 Z" />
        <rect x={320} y={540} width={30} height={46} rx={4} fill="#20160e" />
        <rect x={322} y={556} width={26} height={28} fill="#8a4a1a" opacity={0.6} />
      </g>
    ),
  },
  elevator: {
    base: 'linear-gradient(180deg,#1d222e,#0e1118)',
    interior: true,
    mid: (
      <g>
        <rect width={W} height={H} fill="#1a1f2a" />
        {/* Arka duvar ayna */}
        <rect x={70} y={90} width={260} height={460} fill="#26303f" />
        <path d="M70 90 L170 90 L70 330 Z" fill="#fff" opacity={0.05} />
        <path d="M0 0 L70 90 L70 550 L0 700 Z" fill="#141822" />
        <path d="M400 0 L330 90 L330 550 L400 700 Z" fill="#10141c" />
        <rect x={350} y={300} width={30} height={110} rx={4} fill="#0c0f16" />
        {Array.from({ length: 6 }, (_, i) => (
          <circle key={i} cx={365} cy={316 + i * 15} r={4} fill={i === 3 ? ink.sodium : '#3a4050'} />
        ))}
        <rect x={150} y={40} width={100} height={30} rx={4} fill="#08090c" />
        <text x={200} y={63} textAnchor="middle" fontFamily="Oswald, sans-serif" fontSize={22} fill={ink.danger}>
          17
        </text>
        <path d="M0 700 L70 550 L330 550 L400 700 Z" fill="#0c0f16" />
      </g>
    ),
    light: <rect x={90} y={76} width={220} height={6} fill="#e6e8ee" opacity={0.6} className="loc-flicker" />,
  },
  plaza: {
    base: 'linear-gradient(180deg,#0b1020,#060912)',
    interior: true,
    far: (
      <g>
        <Skyline y={420} color="#0a1022" seed={13} />
        <circle cx={90} cy={120} r={18} fill="#dfe8f7" opacity={0.6} />
      </g>
    ),
    mid: (
      <g>
        {Array.from({ length: 6 }, (_, i) => (
          <rect key={i} x={i * 70} y={0} width={6} height={520} fill="#1a2236" />
        ))}
        {Array.from({ length: 6 }, (_, i) => (
          <rect key={`h${i}`} x={0} y={i * 90} width={W} height={4} fill="#1a2236" />
        ))}
        <rect x={0} y={520} width={W} height={180} fill="#121828" />
        <path d="M0 520 L400 520 L400 700 L0 700 Z" fill="#8fb3e8" opacity={0.05} />
        <rect x={250} y={430} width={130} height={90} fill="#0c1020" />
        <rect x={250} y={426} width={130} height={8} fill="#2a3450" />
      </g>
    ),
    near: <Figure x={300} y={440} s={1} color="#05070d" />,
  },
  ferry_fog: {
    base: 'linear-gradient(180deg,#3a4252,#1c2230 60%,#0f1420)',
    far: (
      <g opacity={0.45}>
        <path d="M60 380 L340 380 L320 410 L80 410 Z M120 380 L120 340 L280 340 L280 380 Z M180 340 L186 300 L204 300 L206 340 Z" fill="#1a2030" />
        {[140, 170, 200, 230, 260].map((x) => (
          <rect key={x} x={x} y={350} width={14} height={10} fill={ink.sodium} opacity={0.6} />
        ))}
      </g>
    ),
    mid: (
      <g>
        <rect x={0} y={410} width={W} height={120} fill="#141a26" />
        <path d="M120 700 L170 430 L230 430 L280 700 Z" fill="#2a2420" />
        {Array.from({ length: 10 }, (_, i) => (
          <rect key={i} x={0} y={440 + i * 26} width={W} height={2} fill="#14100e" opacity={0.6} />
        ))}
      </g>
    ),
    light: (
      <g>
        <circle cx={300} cy={300} r={70} fill="#e8eef8" opacity={0.12} />
        <circle cx={300} cy={300} r={24} fill="#f7e6b0" opacity={0.5} />
      </g>
    ),
    near: (
      <g fill="#07090e">
        <rect x={296} y={300} width={8} height={400} />
        <rect x={120} y={560} width={26} height={40} rx={8} />
        <rect x={254} y={560} width={26} height={40} rx={8} />
      </g>
    ),
  },
  hospital: {
    base: 'linear-gradient(180deg,#1e2a28,#0e1414)',
    interior: true,
    mid: (
      <g>
        <path d="M0 0 L150 260 L150 440 L0 700 Z" fill="#26332f" />
        <path d="M400 0 L250 260 L250 440 L400 700 Z" fill="#1f2a27" />
        <rect x={150} y={260} width={100} height={180} fill="#0f1514" />
        <path d="M0 0 L400 0 L250 260 L150 260 Z" fill="#1a2422" />
        <path d="M0 700 L150 440 L250 440 L400 700 Z" fill="#141c1b" />
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <path d={`M${40 + i * 40} ${220 + i * 60} L${90 + i * 22} ${265 + i * 40} L${90 + i * 22} ${400 + i * 12} L${40 + i * 40} ${470 - i * 20} Z`} fill="#33423d" />
          </g>
        ))}
        <rect x={290} y={480} width={110} height={30} rx={4} fill="#0a0f0e" />
      </g>
    ),
    light: (
      <g>
        {[0, 1, 2, 3].map((i) => (
          <rect
            key={i}
            x={170 - i * 30}
            y={240 - i * 60}
            width={60 + i * 60}
            height={5 + i * 2}
            fill="#e6f7f0"
            opacity={0.55}
            className={i === 2 ? 'loc-flicker' : undefined}
          />
        ))}
        <path d="M0 700 L150 440 L250 440 L400 700 Z" fill="#e6f7f0" opacity={0.05} />
      </g>
    ),
  },
  rooftop: {
    base: 'linear-gradient(180deg,#03050a,#0a0f1d 60%,#1c1a26)',
    far: (
      <g>
        <circle cx={300} cy={110} r={30} fill="#dfe8f7" opacity={0.85} />
        <Skyline y={420} color="#090c16" seed={17} />
      </g>
    ),
    mid: (
      <g fill="#05070d">
        <path d="M0 460 L180 430 L400 450 L400 700 L0 700 Z" />
        <rect x={250} y={330} width={60} height={100} />
        <path d="M244 330 L316 330 L280 300 Z" />
        <rect x={90} y={360} width={4} height={80} />
        <path d="M70 360 L114 360 M78 372 L106 372" stroke="#05070d" strokeWidth={3} />
        <Figure x={200} y={432} s={0.9} />
        <path d="M188 370 Q186 400 190 430" stroke={ink.moon} strokeWidth={1.5} fill="none" opacity={0.7} />
      </g>
    ),
    light: <circle cx={300} cy={110} r={90} fill={ink.moon} opacity={0.08} />,
  },
  radio_night: {
    base: 'linear-gradient(180deg,#090c16,#05070d)',
    interior: true,
    mid: (
      <g>
        <rect width={W} height={H} fill="#10152a" />
        <rect x={0} y={420} width={W} height={280} fill="#1a1410" />
        <rect x={60} y={260} width={280} height={160} rx={16} fill="#2a2018" />
        <rect x={80} y={280} width={150} height={120} rx={60} fill="#1a140e" />
        {Array.from({ length: 7 }, (_, i) => (
          <rect key={i} x={96} y={300 + i * 14} width={118} height={4} fill="#0e0a08" />
        ))}
        <rect x={244} y={290} width={80} height={34} rx={4} fill={ink.sodium} opacity={0.75} className="loc-flicker-soft" />
        <rect x={250} y={302} width={2} height={18} fill="#4a1a0a" />
        <circle cx={284} cy={370} r={22} fill="#120e0a" />
        <path d="M330 260 L380 150" stroke="#120e0a" strokeWidth={4} />
        <rect x={20} y={410} width={110} height={12} rx={2} fill="#2a1e14" transform="rotate(-4 75 416)" />
      </g>
    ),
    light: (
      <g>
        <path d="M0 0 L140 0 L340 700 L0 700 Z" fill={ink.moon} opacity={0.06} />
        <circle cx={284} cy={306} r={90} fill={ink.sodium} opacity={0.1} />
      </g>
    ),
    near: (
      <g>
        <rect x={240} y={440} width={90} height={44} rx={6} fill="#07080c" />
        <text x={285} y={470} textAnchor="middle" fontFamily="Oswald, sans-serif" fontSize={22} fill={ink.danger}>
          03:00
        </text>
      </g>
    ),
  },
  blackout: {
    base: '#000',
    mid: (
      <g>
        <rect x={130} y={160} width={140} height={360} fill="#07080c" />
        <circle cx={248} cy={340} r={5} fill="#1c1c22" />
      </g>
    ),
    // Telefon feneri: dar, sönük bir koni; ekranın geri kalanı zifiri karanlık.
    light: (
      <g className="loc-torch">
        <path d="M200 700 L150 330 L250 330 Z" fill="#f7f0d8" opacity={0.05} />
        <ellipse cx={226} cy={336} rx={44} ry={34} fill="#f7f0d8" opacity={0.07} />
      </g>
    ),
  },
};

function Layer({ depth, children }: { depth: 'far' | 'mid' | 'near' | 'light'; children?: ReactNode }) {
  if (!children) return null;
  return (
    <div className={`loc-layer loc-layer--${depth}`}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice">
        {children}
      </svg>
    </div>
  );
}

export function isInterior(key: BackgroundKey): boolean {
  return Boolean(SCENES[key].interior);
}

/** Bir mekanın katmanlı çizimi. */
export function Location({ id }: { id: BackgroundKey }) {
  const scene = SCENES[id];
  return (
    <div className={`loc loc--${id}`} style={{ background: scene.base }} aria-hidden="true">
      <Layer depth="far">{scene.far}</Layer>
      <Layer depth="mid">{scene.mid}</Layer>
      <Layer depth="light">{scene.light}</Layer>
      <Layer depth="near">{scene.near}</Layer>
    </div>
  );
}
