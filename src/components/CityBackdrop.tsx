import './CityBackdrop.css';

// Yağmurlu liman kenti silüeti: gradyan gökyüzü, sodyum lambası parıltısı, binalar, liman vinci, yağmur.
// Tamamen kodla çizilir (dış görsel yok). Binalar sabit tohumlu rastgele üretilir ki her açılışta aynı olsun.

const W = 430;
const H = 420;

interface Building {
  x: number;
  w: number;
  h: number;
  windows: { x: number; y: number }[];
}

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function makeSkyline(): Building[] {
  const rand = seeded(1907);
  const buildings: Building[] = [];
  let x = -10;
  while (x < W * 0.68) {
    const w = 26 + Math.floor(rand() * 34);
    const h = 130 + Math.floor(rand() * 200);
    const windows: { x: number; y: number }[] = [];
    for (let wy = H - h + 12; wy < H - 14; wy += 14) {
      for (let wx = x + 6; wx < x + w - 8; wx += 10) {
        if (rand() < 0.16) windows.push({ x: wx, y: wy });
      }
    }
    buildings.push({ x, w, h, windows });
    x += w + 2 + Math.floor(rand() * 4);
  }
  return buildings;
}

const skyline = makeSkyline();
// Çatıda bekleyen siluet (Bölüm 1'in son sahnesine gönderme): ekranın görünen kısmındaki en yüksek binada.
const tallest = skyline.filter((b) => b.x > 70 && b.x + b.w < 260).reduce((a, b) => (b.h > a.h ? b : a));

export function CityBackdrop() {
  return (
    <div className="city" aria-hidden="true">
      <div className="city__sky" />
      <div className="city__moon" />
      <div className="city__glow" />
      <svg className="city__svg" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice">
        {/* Uzak katman */}
        <g fill="#111827">
          {skyline.map((b, i) => (
            <rect key={`far${i}`} x={b.x + 14} y={H - b.h * 0.7 - 30} width={b.w} height={b.h} />
          ))}
        </g>
        {/* Yakın katman ve ışıklı pencereler */}
        <g fill="#0d1220">
          {skyline.map((b, i) => (
            <rect key={`b${i}`} x={b.x} y={H - b.h} width={b.w} height={b.h} />
          ))}
        </g>
        <g fill="#F2994A">
          {skyline.flatMap((b, i) =>
            b.windows.map((w, j) => (
              <rect key={`w${i}-${j}`} x={w.x} y={w.y} width={4} height={6} opacity={0.35 + ((i + j) % 4) * 0.12} />
            )),
          )}
        </g>
        {/* Çatıdaki siluet ve ay ışığı kenarı */}
        <g fill="#05070d">
          <ellipse cx={tallest.x + tallest.w / 2} cy={H - tallest.h - 22} rx={5} ry={6} />
          <path d={`M${tallest.x + tallest.w / 2 - 9} ${H - tallest.h} Q${tallest.x + tallest.w / 2} ${H - tallest.h - 20} ${tallest.x + tallest.w / 2 + 9} ${H - tallest.h} Z`} />
        </g>
        <path
          d={`M${tallest.x + tallest.w / 2 + 5} ${H - tallest.h - 26} Q${tallest.x + tallest.w / 2 + 9} ${H - tallest.h - 12} ${tallest.x + tallest.w / 2 + 9} ${H - tallest.h}`}
          stroke="#8fb3e8"
          strokeWidth={1}
          fill="none"
          opacity={0.8}
        />
        {/* Liman vinci */}
        <g stroke="#0d1220" strokeWidth={5} fill="none">
          <path d="M330 420 L330 150 L350 150 L350 420" />
          <path d="M300 150 L420 150" strokeWidth={7} />
          <path d="M330 150 L350 112 L350 150" />
          <path d="M392 150 L392 225" strokeWidth={2} />
        </g>
        <rect x={384} y={225} width={18} height={12} fill="#0d1220" />
        <circle cx={350} cy={110} r={3} fill="#E5484D" className="city__beacon" />
        {/* Rıhtım */}
        <rect x={0} y={H - 8} width={W} height={8} fill="#080b14" />
      </svg>
      <div className="city__fog" />
      <div className="city__rain city__rain--far" />
      <div className="city__rain city__rain--near" />
    </div>
  );
}
