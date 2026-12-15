import { angleAt, pointAt, splitCurve, toPath, type Curve, type Point } from "./mapLayout";

type Tree = { kind: "round" | "pine"; at: Point; size: number };

const TREES: Tree[] = [
  { kind: "round", at: [34, 300], size: 1.05 },
  { kind: "round", at: [66, 318], size: 0.8 },
  { kind: "pine", at: [354, 262], size: 0.9 },
  { kind: "pine", at: [328, 250], size: 0.7 },
  { kind: "round", at: [366, 392], size: 0.75 },
  { kind: "pine", at: [24, 486], size: 0.95 },
  { kind: "pine", at: [48, 500], size: 0.7 },
  { kind: "round", at: [362, 470], size: 1 },
  { kind: "round", at: [22, 612], size: 0.8 },
  { kind: "round", at: [352, 660], size: 1.1 },
  { kind: "round", at: [318, 690], size: 0.8 },
  { kind: "pine", at: [212, 694], size: 0.7 },
  { kind: "pine", at: [246, 268], size: 0.6 },
];

const FLOWERS: [x: number, y: number, pink: boolean][] = [
  [178, 600, false],
  [250, 470, false],
  [30, 420, true],
  [216, 320, false],
  [84, 256, true],
  [268, 646, false],
  [160, 330, true],
  [196, 532, true],
];

const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** 거점 수에 따라 길이 바뀌므로, 길이나 거점과 겹치는 장식은 뺀다 */
function clearOf(nodes: Point[], roads: Curve[]) {
  const road = roads.flatMap((r) => Array.from({ length: 13 }, (_, i) => pointAt(r, i / 12)));
  return (at: Point, room: number) =>
    road.every((p) => distance(p, at) > 22 + room) && nodes.every(([x, y]) => Math.abs(x - at[0]) > 60 + room || at[1] < y - 112 || at[1] > y + 52 + room);
}

function TreeShape({ kind, at: [x, y], size }: Tree) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <ellipse cy="2" rx="16" ry="5" fill="#5daf4b" opacity=".55" />
      <rect x="-3.5" y="-16" width="7" height="18" rx="3" fill="#a9714b" />
      {kind === "round" ? (
        <>
          <circle cy="-30" r="19" fill="#4fb163" />
          <path d="M8 -47A19 19 0 0 1 -4 -11.5A22 22 0 0 0 8 -47Z" fill="#3b9550" />
        </>
      ) : (
        <>
          <path d="M0 -52L16 -26H8L19 -8H-19L-8 -26H-16Z" fill="#3fa167" stroke="#3fa167" strokeWidth="4" strokeLinejoin="round" />
          <path d="M0 -52L16 -26H8L19 -8H0Z" fill="#2f8a56" />
        </>
      )}
    </g>
  );
}

function Bridge({ road }: { road: Curve }) {
  const span = splitCurve(splitCurve(road, 0.66)[0], 0.5)[1];
  const planks = [0.12, 0.31, 0.5, 0.69, 0.88];
  return (
    <g fill="none">
      <path d={toPath(span)} stroke="#8a5a3a" strokeWidth="44" />
      <path d={toPath(span)} stroke="#c98f5e" strokeWidth="32" />
      {planks.map((t) => {
        const [x, y] = pointAt(span, t);
        return <path key={t} d="M-15 0H15" stroke="#a9714b" strokeWidth="2.5" transform={`translate(${x} ${y}) rotate(${angleAt(span, t)})`} />;
      })}
    </g>
  );
}

function Hoofprints({ road }: { road: Curve }) {
  return [0.36, 0.47, 0.58, 0.69].map((t, i) => {
    const [x, y] = pointAt(road, t);
    return (
      <path
        key={t}
        d="M-1.2 6C-6.5 6-6.5-1-2.6-7C-1-5-.9 1-1.2 6ZM1.2 6C6.5 6 6.5-1 2.6-7C1-5 .9 1 1.2 6Z"
        fill="#a9714b"
        transform={`translate(${x} ${y + (i % 2 ? 4 : -4)}) rotate(${angleAt(road, t)}) scale(.85)`}
      />
    );
  });
}

interface Props {
  nodes: Point[];
  roads: Curve[];
  walked: Curve[];
  /** 끝까지 걸은 길의 수. 발자국은 여기에만 찍는다 */
  finished: number;
}

/** 들판, 강, 길을 그린 배경. 화면 낭독기에는 읽히지 않는다 */
export default function MapScenery({ nodes, roads, walked, finished }: Props) {
  const isClear = clearOf(nodes, roads);
  const bridgeAt = Math.floor((nodes.length - 1) / 2);
  const river = (nodes[bridgeAt][1] + (nodes[bridgeAt + 1]?.[1] ?? nodes[bridgeAt][1])) / 2;

  return (
    <svg className="map__scenery" viewBox="0 0 390 844" aria-hidden="true">
      <g fill="#fff" opacity=".95">
        <path d="M29 138a9 9 0 0 1 0-18h4a13 13 0 0 1 20-8a17 17 0 0 1 32 8h5a9 9 0 0 1 0 18Z" />
        <path d="M290 150a9 9 0 0 1 0-18h4a13 13 0 0 1 20-8a17 17 0 0 1 32 8h5a9 9 0 0 1 0 18Z" />
      </g>
      <path d="M-200 190H0C60 140 120 150 190 176C260 140 330 140 390 178H590V1000H-200Z" fill="var(--k-hill-far)" />
      <path d="M-200 226H0C70 186 150 190 220 208C290 188 350 196 390 214H590V1000H-200Z" fill="var(--k-hill)" />
      <g fill="#8cd16c">
        <path d="M-200 262H0C40 244 96 262 120 290C146 320 70 350 0 340H-200Z" />
        <path d="M590 420H390C340 416 300 440 310 474C320 504 360 500 390 496H590Z" />
        <path d="M-200 520H0C50 506 120 530 130 566C138 596 60 600 0 590H-200Z" />
        <path d="M590 600H390C330 606 250 640 262 690C270 730 340 740 390 736H590Z" />
      </g>
      <g transform={`translate(0 ${river - 383})`} fill="none" strokeLinecap="round">
        <path d="M-200 366H-10C60 350 120 388 190 394C262 400 320 446 400 420H590" stroke="#6cbf56" strokeWidth="42" />
        <path d="M-200 362H-10C60 346 120 384 190 390C262 396 320 442 400 416H590" stroke="#62c3ee" strokeWidth="30" />
        <path d="M24 358h22M78 366h14M262 400h20M338 424h24" stroke="#b9e9fb" strokeWidth="3" />
      </g>
      <g fill="none" strokeLinecap="round">
        {roads.map((r, i) => (
          <path key={i} d={toPath(r)} stroke="var(--k-road-edge)" strokeWidth="34" />
        ))}
        {roads.map((r, i) => (
          <path key={i} d={toPath(r)} stroke="var(--k-road)" strokeWidth="27" />
        ))}
      </g>
      {roads[bridgeAt] && <Bridge road={roads[bridgeAt]} />}
      <g fill="none" strokeLinecap="round">
        {walked.map((r, i) => (
          <path key={i} d={toPath(r)} stroke="var(--k-sun)" strokeWidth="13" />
        ))}
      </g>
      {roads.slice(0, finished).map((r, i) => (
        <Hoofprints key={i} road={r} />
      ))}
      {FLOWERS.filter(([x, y]) => isClear([x, y], 6)).map(([x, y, pink]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y})`} fill={pink ? "#ffb3a7" : "#fff"}>
          <circle cx="-3" r="2.6" />
          <circle cx="3" r="2.6" />
          <circle cy="-3" r="2.6" />
          <circle cy="3" r="2.6" />
          <circle r="2" fill="#ffc93c" />
        </g>
      ))}
      {TREES.filter((t) => isClear(t.at, 14)).map((t) => (
        <TreeShape key={t.at.join()} {...t} />
      ))}
    </svg>
  );
}
