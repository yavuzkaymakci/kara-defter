import { useId, type ReactNode } from 'react';
import type { Expression } from '../engine/types';
import { ink, signature, skin } from './palette';
import './Portrait.css';

// Karakter portreleri (13.2). Noir çizgi roman: düz renk, sert gölge, kontur yok.
// Katman sırası: gövde/kıyafet → boyun/kafa → yüz ifadesi → saç → imza obje → sert gölge.
// Görünüm kutusu 200×240; büst alttan kesilir.

export type EgeOutfit = 'hoodie' | 'jacket' | 'coat';
export const PORTRAIT_IDS = ['ege', 'kenan', 'leyla', 'rizza', 'nil', 'aksoy', 'stranger', 'kerem', 'radio', 'nurse'] as const;
export type PortraitId = (typeof PORTRAIT_IDS)[number];

export function hasPortrait(id: string | undefined | null): id is PortraitId {
  return Boolean(id && (PORTRAIT_IDS as readonly string[]).includes(id));
}

interface FaceSpec {
  head: string;
  /** Kafanın sağ yarısını kaplayan gölge (kafa şekline kırpılır). */
  shadow: string;
  skin: string;
  eyeY: number;
  eyeDx?: number;
  browColor?: string;
  /** Göz altı yorgunluğu (Ege). */
  tired?: boolean;
  /** Gölgenin koyuluğu: Nil sıcak ışıkta, gölgesi yumuşak. */
  shadowOpacity?: number;
  mouthY?: number;
  /** Kulakların merkezden uzaklığı (kafa genişliğine göre). */
  earDx?: number;
  /** Aydınlık taraftaki kenar ışığının rengi. */
  rim?: string;
  /** Boyun genişliği: çene altı gölgesi yalnızca boynun üstüne düşer. */
  neck?: number;
}

const CX = 100;

function Eye({ x, y, expr }: { x: number; y: number; expr: Expression }) {
  if (expr === 'afraid') {
    return (
      <g>
        <ellipse cx={x} cy={y} rx={6} ry={5} fill="#e8e2da" />
        <circle cx={x} cy={y} r={2.2} fill="#140f14" />
      </g>
    );
  }
  const lid = expr === 'angry' ? 1.6 : expr === 'tense' ? 2.4 : 3.6;
  const slant = expr === 'angry' ? (x < CX ? 1.5 : -1.5) : 0;
  return (
    <g>
      <path d={`M${x - 6} ${y + slant} Q${x} ${y - lid} ${x + 6} ${y - slant} Q${x} ${y + 2.6} ${x - 6} ${y + slant} Z`} fill="#16101a" />
      <circle cx={x - 1.5} cy={y - 0.6} r={0.9} fill="#e6e8ee" opacity={0.8} />
    </g>
  );
}

function Brow({ x, y, expr, color }: { x: number; y: number; expr: Expression; color: string }) {
  const inner = x < CX ? x + 8 : x - 8;
  const outer = x < CX ? x - 8 : x + 8;
  const dIn = expr === 'angry' ? 5 : expr === 'tense' ? 2.5 : expr === 'afraid' ? -4 : 0;
  const dOut = expr === 'angry' ? -2 : expr === 'afraid' ? 1 : 0;
  return <path d={`M${outer} ${y + dOut} L${inner} ${y + dIn} L${inner} ${y + dIn + 3} L${outer} ${y + dOut + 2.4} Z`} fill={color} />;
}

function Mouth({ y, expr }: { y: number; expr: Expression }) {
  switch (expr) {
    case 'afraid':
      return <ellipse cx={CX} cy={y + 1} rx={5} ry={6} fill="#2a1418" />;
    case 'angry':
      return (
        <g>
          <path d={`M${CX - 11} ${y + 2} Q${CX} ${y - 4} ${CX + 11} ${y + 2} L${CX + 9} ${y + 6} Q${CX} ${y + 3} ${CX - 9} ${y + 6} Z`} fill="#2a1418" />
          <rect x={CX - 7} y={y} width={14} height={2} fill="#ddd2c4" opacity={0.85} />
        </g>
      );
    case 'tense':
      return <path d={`M${CX - 10} ${y + 1} L${CX + 10} ${y} L${CX + 10} ${y + 2.2} L${CX - 10} ${y + 2.6} Z`} fill="#3a2024" />;
    default:
      return <path d={`M${CX - 9} ${y} Q${CX} ${y + 3} ${CX + 9} ${y} Q${CX} ${y + 4.5} ${CX - 9} ${y} Z`} fill="#4a2a2c" />;
  }
}

/** Ortak yüz: kafa, ifade, burun ve kafa şekline kırpılmış sert gölge. */
function Face({ spec, expr, children }: { spec: FaceSpec; expr: Expression; children?: ReactNode }) {
  const uid = useId().replace(/:/g, '');
  const clip = `face${uid}`;
  const lit = `lit${uid}`;
  const dx = spec.eyeDx ?? 15;
  const ear = spec.earDx ?? 28;
  const mouthY = spec.mouthY ?? spec.eyeY + 34;
  const brow = spec.browColor ?? '#1b1418';
  return (
    <g>
      <defs>
        <clipPath id={clip}>
          <path d={spec.head} />
        </clipPath>
        <clipPath id={lit}>
          <rect x={0} y={0} width={CX - 4} height={240} />
        </clipPath>
      </defs>
      {/* Çene altı gölgesi boynu kısaltır */}
      <rect x={CX - (spec.neck ?? 24) / 2} y={mouthY} width={spec.neck ?? 24} height={30} fill={ink.shadow} opacity={(spec.shadowOpacity ?? 0.93) * 0.85} />
      {/* Kulaklar: biri ışıkta, biri gölgede */}
      <ellipse cx={CX - ear} cy={spec.eyeY + 8} rx={5} ry={9} fill={spec.skin} />
      <ellipse cx={CX + ear} cy={spec.eyeY + 8} rx={5} ry={9} fill={ink.shadow} />
      <path d={spec.head} fill={spec.skin} />
      {/* Burun gölgesi */}
      <path d={`M${CX + 1} ${spec.eyeY + 6} L${CX + 6} ${spec.eyeY + 22} L${CX - 3} ${spec.eyeY + 23} Z`} fill="#000" opacity={0.22} />
      <Eye x={CX - dx} y={spec.eyeY} expr={expr} />
      <Eye x={CX + dx} y={spec.eyeY} expr={expr} />
      <Brow x={CX - dx} y={spec.eyeY - 11} expr={expr} color={brow} />
      <Brow x={CX + dx} y={spec.eyeY - 11} expr={expr} color={brow} />
      {spec.tired && (
        <path
          d={`M${CX - dx - 6} ${spec.eyeY + 5} Q${CX - dx} ${spec.eyeY + 9} ${CX - dx + 6} ${spec.eyeY + 5} L${CX - dx + 5} ${spec.eyeY + 6.5} Q${CX - dx} ${spec.eyeY + 10} ${CX - dx - 5} ${spec.eyeY + 6.5} Z`}
          fill="#000"
          opacity={0.25}
        />
      )}
      <Mouth y={mouthY} expr={expr} />
      {children}
      {/* Sert noir gölge: kafa şekline kırpılır, altındaki çizgiler silik görünür */}
      <g clipPath={`url(#${clip})`}>
        <path d={spec.shadow} fill={ink.shadow} opacity={spec.shadowOpacity ?? 0.93} />
      </g>
      {/* Aydınlık taraftaki ince kenar ışığı */}
      <g clipPath={`url(#${lit})`}>
        <path d={spec.head} fill="none" stroke={spec.rim ?? '#f3d2b0'} strokeWidth={2.2} opacity={0.75} />
      </g>
    </g>
  );
}

const STD_HEAD = 'M72 78 Q72 44 100 42 Q128 44 128 78 L127 104 Q124 130 100 140 Q76 130 73 104 Z';
// Kırık kenarlı gölge: yüzün yarısından fazlası karanlıkta kalır (13.2).
const STD_SHADOW = 'M98 30 L108 50 L100 66 L112 82 L104 98 L116 116 L102 132 L108 150 L150 150 L150 30 Z';

// ---------------------------------------------------------------------------

function Ege({ expr, outfit }: { expr: Expression; outfit: EgeOutfit }) {
  const s = signature.ege;
  return (
    <g>
      {outfit === 'hoodie' && (
        <g>
          {/* Kapüşon kafanın arkasında */}
          <path d="M52 132 Q44 56 100 46 Q156 56 148 132 Q138 150 100 156 Q62 150 52 132 Z" fill="#2c3546" />
          <path d="M18 240 Q26 176 100 164 Q174 176 182 240 Z" fill="#3b4658" />
          <path d="M100 164 L134 240 L182 240 Q174 176 100 164 Z" fill={ink.shadow} opacity={0.55} />
          <path d="M62 150 Q100 178 138 150 L132 166 Q100 186 68 166 Z" fill={s} opacity={0.75} />
          <rect x={88} y={176} width={3} height={30} fill="#d9dde6" />
          <rect x={109} y={176} width={3} height={26} fill="#d9dde6" />
        </g>
      )}
      {outfit === 'jacket' && (
        <g>
          <path d="M18 240 Q26 174 100 164 Q174 174 182 240 Z" fill="#23242c" />
          <path d="M100 166 L84 240 L116 240 Z" fill={s} />
          <path d="M70 168 L100 200 L86 240 L58 240 L62 176 Z" fill="#2e3038" />
          <path d="M130 168 L100 200 L114 240 L142 240 L138 176 Z" fill="#191a20" />
          <path d="M44 196 Q50 186 58 186" stroke="#4a4c58" strokeWidth={2} fill="none" />
        </g>
      )}
      {outfit === 'coat' && (
        <g>
          <path d="M14 240 Q22 170 100 160 Q178 170 186 240 Z" fill="#17181f" />
          {/* Yukarı kaldırılmış yaka */}
          <path d="M64 140 L58 186 L100 204 L142 186 L136 140 L122 170 L100 182 L78 170 Z" fill="#22232c" />
          <path d="M78 170 L100 182 L122 170 L116 196 L100 204 L84 196 Z" fill={s} />
          <rect x={98} y={204} width={4} height={36} fill="#0c0d12" />
        </g>
      )}
      <rect x={88} y={128} width={24} height={36} fill={skin.ege} />
      <rect x={100} y={128} width={12} height={36} fill={ink.shadow} opacity={0.8} />
      <Face spec={{ head: STD_HEAD, shadow: STD_SHADOW, skin: skin.ege, eyeY: 90, tired: true, rim: signature.ege }} expr={expr} />
      {/* Islak, dağınık saç */}
      <path
        d="M68 82 Q62 44 98 36 Q136 34 134 74 L128 66 L126 80 L118 62 L112 76 L104 60 L96 74 L90 58 L82 76 L76 64 Z"
        fill="#14161c"
      />
      <path d="M86 46 Q100 40 116 46" stroke={s} strokeWidth={2} fill="none" opacity={0.7} />
      <path d="M96 74 L94 84 L99 76 Z M118 62 L121 74 L123 64 Z" fill="#14161c" />
    </g>
  );
}

function Kenan({ expr }: { expr: Expression }) {
  const head = 'M76 76 Q76 44 100 40 Q124 44 124 76 L122 104 Q116 132 100 146 Q84 132 78 104 Z';
  return (
    <g>
      {/* Deve tüyü palto, kalkık yaka */}
      <path d="M24 240 Q34 180 100 168 Q166 180 176 240 Z" fill="#b08850" />
      <path d="M100 168 L176 240 L130 240 Z" fill={ink.shadow} opacity={0.6} />
      <path d="M66 150 L56 210 L100 226 L80 180 Z" fill="#c49a5e" />
      <path d="M134 150 L144 210 L100 226 L120 180 Z" fill="#7a5c34" />
      <path d="M82 162 Q100 176 118 162 L114 182 Q100 190 86 182 Z" fill={signature.kenan} />
      <rect x={90} y={132} width={20} height={34} fill={skin.kenan} />
      <rect x={100} y={132} width={10} height={34} fill={ink.shadow} opacity={0.8} />
      <Face
        spec={{ head, shadow: 'M96 28 L106 48 L98 66 L110 84 L102 102 L112 122 L100 158 L150 158 L150 28 Z', skin: skin.kenan, eyeY: 88, eyeDx: 13, mouthY: 120, earDx: 25, neck: 20 }}
        expr={expr}
      >
        {/* Kürdan ağız kenarında */}
        <path d="M108 120 L130 113" stroke="#e8d9b0" strokeWidth={2} strokeLinecap="round" />
      </Face>
      {/* Geriye yatırılmış saç, sivri saç çizgisi */}
      <path d="M74 74 Q70 38 100 32 Q130 38 126 74 Q120 52 108 50 L100 60 L92 50 Q80 52 74 74 Z" fill="#1d1612" />
    </g>
  );
}

function Leyla({ expr }: { expr: Expression }) {
  return (
    <g>
      <path d="M22 240 Q32 178 100 168 Q168 178 178 240 Z" fill="#7e2723" />
      <path d="M100 170 L178 240 L132 240 Z" fill={ink.shadow} opacity={0.55} />
      {/* Yağmurluk yakası */}
      <path d="M70 160 L60 214 L100 196 Z" fill={signature.leyla} />
      <path d="M130 160 L140 214 L100 196 Z" fill="#9c302b" />
      <rect x={90} y={128} width={20} height={36} fill={skin.leyla} />
      <rect x={100} y={128} width={10} height={36} fill={ink.shadow} opacity={0.8} />
      {/* Ses kayıt cihazı ve askısı */}
      <path d="M84 150 L96 206 M116 150 L104 206" stroke="#1a1a1e" strokeWidth={2} />
      <rect x={88} y={202} width={24} height={30} rx={3} fill="#1e1e24" />
      <rect x={92} y={208} width={16} height={8} fill="#3a3a44" />
      <circle cx={104} cy={224} r={2.6} fill="#ff3b30" className="portrait__led" />
      <Face spec={{ head: STD_HEAD, shadow: STD_SHADOW, skin: skin.leyla, eyeY: 90, rim: ink.moon, neck: 20 }} expr={expr} />
      {/* Kısa küt saç, düz kâkül */}
      <path d="M64 120 Q58 42 100 36 Q142 42 136 120 L126 120 L126 72 L74 72 L74 120 Z" fill="#16121a" />
      <path d="M74 72 L126 72 L126 78 L74 78 Z" fill="#16121a" />
    </g>
  );
}

function Rizza({ expr }: { expr: Expression }) {
  const head = 'M64 80 Q64 46 100 44 Q136 46 136 80 L135 108 Q130 136 100 144 Q70 136 65 108 Z';
  return (
    <g>
      {/* Geniş omuzlar, liman yeleği */}
      <path d="M4 240 Q12 168 100 158 Q188 168 196 240 Z" fill="#2a2a30" />
      <path d="M38 180 Q46 166 76 160 L84 240 L30 240 Z" fill={signature.rizza} />
      <path d="M162 180 Q154 166 124 160 L116 240 L170 240 Z" fill="#7a3a1e" />
      <rect x={38} y={206} width={44} height={6} fill="#e6d36a" opacity={0.85} />
      <rect x={118} y={206} width={44} height={6} fill="#8a7a34" opacity={0.85} />
      <rect x={84} y={134} width={32} height={30} fill={skin.rizza} />
      <rect x={100} y={134} width={16} height={30} fill={ink.shadow} opacity={0.8} />
      <Face
        spec={{ head, shadow: 'M100 30 L112 52 L104 72 L118 92 L108 110 L122 128 L104 156 L160 156 L160 30 Z', skin: skin.rizza, eyeY: 92, eyeDx: 17, browColor: '#5a5a5a', mouthY: 128, earDx: 37, rim: '#f2b27a', neck: 32 }}
        expr={expr}
      >
        {/* Kalın bıyık */}
        <path d="M78 120 Q100 108 122 120 Q118 128 100 122 Q82 128 78 120 Z" fill="#9a9a9a" />
      </Face>
      {/* Kasket: düz tepe, öne uzanan siper */}
      <path d="M60 76 Q60 52 96 48 Q136 46 142 70 L142 76 Q100 68 60 78 Z" fill="#4a3a2e" />
      <path d="M96 48 Q120 46 134 54 L130 58 Q114 52 98 54 Z" fill="#5c4a3a" />
      <path d="M100 70 Q130 66 156 80 L150 88 Q126 76 100 78 Z" fill="#2e241c" />
    </g>
  );
}

function Nil({ expr }: { expr: Expression }) {
  return (
    <g>
      {/* Eczacı önlüğü: oyunun tek sıcak ışıklı karakteri */}
      <path d="M20 240 Q30 178 100 168 Q170 178 180 240 Z" fill="#e6e8ee" />
      <path d="M100 170 L180 240 L140 240 Z" fill="#b8bac6" />
      <path d="M100 170 L84 240 L116 240 Z" fill="#c9cbd4" />
      <path d="M72 160 Q100 182 128 160 L122 178 Q100 196 78 178 Z" fill={signature.nil} />
      {/* Eczane rozeti */}
      <rect x={124} y={196} width={20} height={14} rx={2} fill={signature.nil} />
      <path d="M132 199 h4 v3 h3 v4 h-3 v3 h-4 v-3 h-3 v-4 h3 Z" fill="#e6e8ee" />
      <rect x={90} y={128} width={20} height={36} fill={skin.nil} />
      <Face
        spec={{ head: STD_HEAD, shadow: 'M110 30 Q124 70 116 96 Q126 120 110 150 L150 150 L150 30 Z', skin: skin.nil, eyeY: 90, shadowOpacity: 0.35, browColor: '#4a2e20', rim: '#ffd9a0', neck: 20 }}
        expr={expr}
      />
      {/* Toplanmış saç */}
      <path d="M68 92 Q60 40 100 36 Q140 40 132 92 Q128 60 100 54 Q72 60 68 92 Z" fill="#5a3a28" />
      <circle cx={100} cy={34} r={14} fill="#5a3a28" />
      <path d="M78 50 Q96 42 112 46" stroke="#a8724e" strokeWidth={2.5} fill="none" />
    </g>
  );
}

function Aksoy({ expr }: { expr: Expression }) {
  const head = 'M74 80 Q74 46 100 44 Q126 46 126 80 L125 106 Q121 132 100 142 Q79 132 75 106 Z';
  const glint = expr === 'angry' ? '#ff6a3a' : expr === 'tense' ? '#8fb3e8' : expr === 'afraid' ? '#e6e8ee' : null;
  return (
    <g>
      <path d="M22 240 Q32 176 100 166 Q168 176 178 240 Z" fill="#15151c" />
      <path d="M86 166 L100 200 L114 166 Z" fill="#d9dde6" />
      <path d="M96 172 L100 214 L104 172 Z" fill="#2a1a20" />
      <path d="M70 168 L100 210 L76 240 L50 240 Z" fill="#1d1d26" />
      {/* Yüz tamamen gölgede, yalnızca kenar ışığı */}
      <rect x={90} y={130} width={20} height={36} fill={ink.shadow} />
      <path d={head} fill={ink.shadow} />
      <path d="M75 106 Q72 80 76 62" stroke={ink.moon} strokeWidth={2} fill="none" opacity={0.5} />
      {glint && (
        <g>
          <rect x={83} y={90} width={8} height={2} fill={glint} opacity={0.9} />
          <rect x={109} y={90} width={8} height={2} fill={glint} opacity={0.9} />
        </g>
      )}
      {/* Beyaz saç, yalnızca kenarı ışık alır */}
      <path d="M72 78 Q70 40 100 38 Q130 40 128 78 Q122 54 100 52 Q78 54 72 78 Z" fill="#2a2a34" />
      <path d="M74 70 Q78 46 100 42" stroke="#d9dde6" strokeWidth={3} fill="none" opacity={0.7} />
      {/* El ve yüzük: yalnızca yüzük ışık alır */}
      <path d="M118 240 L124 200 Q128 186 142 188 L150 196 L146 240 Z" fill="#1a141c" />
      <circle cx={132} cy={202} r={6} fill="none" stroke={signature.aksoy} strokeWidth={3} />
      <circle cx={134} cy={199} r={2} fill="#fff6c8" className="portrait__ring" />
    </g>
  );
}

function Stranger({ expr }: { expr: Expression }) {
  const cracked = expr === 'angry' || expr === 'afraid';
  return (
    <g>
      {/* Asansör aynası: yalnızca bulanık bir yansıma */}
      <rect x={30} y={20} width={140} height={220} fill="#2a3040" />
      <rect x={36} y={26} width={128} height={208} fill="#1a2030" />
      <g opacity={expr === 'tense' ? 0.55 : 0.75} transform={expr === 'tense' ? 'translate(4 0)' : undefined}>
        <ellipse cx={100} cy={96} rx={24} ry={30} fill="#0c0f18" />
        <path d="M50 234 Q56 150 100 140 Q144 150 150 234 Z" fill="#0c0f18" />
        <rect x={136} y={140} width={4} height={94} fill="#0c0f18" />
      </g>
      {expr === 'tense' && <ellipse cx={92} cy={96} rx={24} ry={30} fill="#0c0f18" opacity={0.35} />}
      <path d="M36 26 L90 26 L36 120 Z" fill="#fff" opacity={0.06} />
      {cracked && (
        <path
          d="M110 30 L96 90 L120 120 L104 170 L118 234 M96 90 L60 110 M120 120 L160 128"
          stroke={expr === 'angry' ? '#e5484d' : '#cfd6e6'}
          strokeWidth={1.5}
          fill="none"
          opacity={0.7}
        />
      )}
    </g>
  );
}

function Kerem({ expr }: { expr: Expression }) {
  return (
    <g transform="rotate(-4 100 130)">
      {/* Polaroid: Kerem asla tam görünmez */}
      <rect x={30} y={20} width={140} height={190} fill="#e9e2d0" />
      <rect x={40} y={30} width={120} height={140} fill="#2a2430" />
      <rect x={40} y={110} width={120} height={60} fill="#3a2a24" />
      {/* Sırtı dönük figür */}
      <ellipse cx={100} cy={92} rx={20} ry={24} fill="#0e0b10" />
      <path d="M58 170 Q62 118 100 112 Q138 118 142 170 Z" fill="#0e0b10" />
      {expr === 'tense' && <path d="M40 30 L160 30 L160 70 L140 62 L126 80 L108 64 L90 84 L72 66 L56 78 L40 70 Z" fill="#e9e2d0" />}
      {(expr === 'angry' || expr === 'afraid') && (
        <path d="M74 74 L128 104 M70 96 L132 78 M80 70 L120 114 M86 110 L118 68" stroke="#e9e2d0" strokeWidth={3} opacity={0.85} />
      )}
      <rect x={40} y={30} width={120} height={140} fill="#f2994a" opacity={0.12} />
    </g>
  );
}

function Radio({ expr }: { expr: Expression }) {
  const color = expr === 'angry' ? ink.danger : expr === 'afraid' ? '#8a93a6' : ink.sodium;
  return (
    <g className={`portrait__wave wave-${expr}`}>
      {Array.from({ length: 15 }, (_, i) => (
        <rect key={i} x={22 + i * 11} y={70} width={6} height={100} rx={3} fill={color} style={{ animationDelay: `${(i * 97) % 600}ms` }} />
      ))}
    </g>
  );
}

function Nurse({ expr }: { expr: Expression }) {
  return (
    <g>
      <path d="M22 240 Q32 178 100 168 Q168 178 178 240 Z" fill="#3c6f80" />
      <path d="M100 170 L178 240 L132 240 Z" fill={ink.shadow} opacity={0.5} />
      <path d="M84 168 L100 196 L116 168 Z" fill="#2b5260" />
      <rect x={90} y={128} width={20} height={36} fill={skin.nurse} />
      <Face spec={{ head: STD_HEAD, shadow: STD_SHADOW, skin: skin.nurse, eyeY: 90 }} expr={expr} />
      <path d="M68 86 Q62 42 100 38 Q138 42 132 86 Q126 58 100 56 Q74 58 68 86 Z" fill="#2a1e1a" />
      <path d="M76 46 L124 46 L120 30 L80 30 Z" fill="#e6e8ee" />
    </g>
  );
}

interface Props {
  id: PortraitId;
  expression?: Expression;
  outfit?: EgeOutfit;
  className?: string;
}

const BACKLIGHT: Partial<Record<PortraitId, string>> = {
  ege: signature.ege,
  kenan: signature.kenan,
  leyla: signature.leyla,
  rizza: signature.rizza,
  nil: signature.nil,
  aksoy: signature.aksoy,
  nurse: '#9ad0c0',
};

/** Katmanlı karakter portresi. */
export function Portrait({ id, expression = 'neutral', outfit = 'hoodie', className = '' }: Props) {
  const glowId = `glow${useId().replace(/:/g, '')}`;
  const glow = BACKLIGHT[id];
  const body: Record<PortraitId, ReactNode> = {
    ege: <Ege expr={expression} outfit={outfit} />,
    kenan: <Kenan expr={expression} />,
    leyla: <Leyla expr={expression} />,
    rizza: <Rizza expr={expression} />,
    nil: <Nil expr={expression} />,
    aksoy: <Aksoy expr={expression} />,
    stranger: <Stranger expr={expression} />,
    kerem: <Kerem expr={expression} />,
    radio: <Radio expr={expression} />,
    nurse: <Nurse expr={expression} />,
  };
  return (
    <svg className={`portrait portrait--${id} ${className}`} viewBox="0 0 200 240" aria-hidden="true">
      {glow && (
        <>
          <defs>
            <radialGradient id={glowId}>
              <stop offset="0%" stopColor={glow} stopOpacity={0.45} />
              <stop offset="100%" stopColor={glow} stopOpacity={0} />
            </radialGradient>
          </defs>
          <circle cx={78} cy={92} r={92} fill={`url(#${glowId})`} />
        </>
      )}
      {body[id]}
    </svg>
  );
}

/** Ege'nin kıyafeti hikayedeki yükselişini gösterir (13.2): Bölüm 1–4 kapüşon, 5–8 ceket, 9 palto. */
export function egeOutfitFor(chapterIndex: number): EgeOutfit {
  if (chapterIndex >= 8) return 'coat';
  if (chapterIndex >= 4) return 'jacket';
  return 'hoodie';
}
