import { spotsOf, type Spot } from "@/lib/route";

const WIDTH = 350;
const HEIGHT = 262;
const PAD = 44;

/** 거점 위치로 그린 간단한 약도. 다른 추천 길은 회색으로 함께 보여 준다 */
export default function RouteMap({ codes, others }: { codes: string[]; others: string[][] }) {
  const lines = [codes, ...others].map(spotsOf);
  const all = lines.flat();
  const lats = all.map((s) => s.lat);
  const lngs = all.map((s) => s.lng);
  const [south, north, west, east] = [Math.min(...lats), Math.max(...lats), Math.min(...lngs), Math.max(...lngs)];
  const x = (s: Spot) => PAD + ((s.lng - west) / (east - west || 1)) * (WIDTH - PAD * 2);
  const y = (s: Spot) => HEIGHT - PAD - ((s.lat - south) / (north - south || 1)) * (HEIGHT - PAD * 2 - 10);
  const path = (line: Spot[]) => line.map((s, i) => `${i ? "L" : "M"}${x(s).toFixed(1)} ${y(s).toFixed(1)}`).join("");
  const [main] = lines;
  const ends = [main[0], main[main.length - 1]];

  return (
    <svg className="p-map" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={`${main.map((s) => s.name).join(", ")} 순서로 지나는 길`}>
      <rect width={WIDTH} height={HEIGHT} fill="#eef1f4" />
      <g stroke="#fff" strokeWidth="14" fill="none">
        <path d="M-10 70L360 20M-10 150L360 96M-10 232L360 176M50-10L96 280M160-10L206 280M268-10L314 280" />
      </g>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {lines.slice(1).map((line, i) => (
          <path key={i} d={path(line)} stroke="var(--gray-400)" strokeWidth="5" />
        ))}
        <path d={path(main)} stroke="var(--p-green)" strokeWidth="6" />
      </g>
      {main.slice(1, -1).map((s) => (
        <circle key={s.code} cx={x(s)} cy={y(s)} r="7" fill="#fff" stroke="var(--p-green-deep)" strokeWidth="4" />
      ))}
      {ends.map((s) => (
        <g key={s.code}>
          <circle cx={x(s)} cy={y(s)} r="9" fill="var(--gray-900)" stroke="#fff" strokeWidth="3" />
          <text x={x(s)} y={y(s) - 16} textAnchor="middle" className="p-map__name">
            {s.code === "home" ? "집" : "학교"}
          </text>
        </g>
      ))}
    </svg>
  );
}
