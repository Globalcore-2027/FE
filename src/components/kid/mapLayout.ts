export type Point = [x: number, y: number];
export type Curve = [Point, Point, Point, Point];

/** 지도는 390 x 844 좌표로 그리고 화면 크기에 맞춰 늘리거나 줄인다 */
export const MAP = { width: 390, height: 844, top: 226, bottom: 648, left: 104, right: 288 } as const;

/** 거점을 아래(출발)에서 위(도착)로 좌우 번갈아 놓는다 */
export function layoutNodes(count: number): Point[] {
  const gap = count > 1 ? (MAP.bottom - MAP.top) / (count - 1) : 0;
  return Array.from({ length: count }, (_, i) => {
    const onLeft = i % 2 === 0;
    const isGoal = i === count - 1 && i > 0;
    // 도착은 언덕 가운데 쪽에 둔다
    const inset = isGoal ? 60 : 0;
    return [onLeft ? MAP.left + inset : MAP.right - inset, MAP.bottom - gap * i];
  });
}

/** 이웃한 거점을 위로 감아 올라가는 길로 잇는다 */
export function layoutRoads(nodes: Point[]): Curve[] {
  return nodes.slice(1).map((to, i) => {
    const from = nodes[i];
    const bend = (from[1] - to[1]) * 0.7;
    return [from, [from[0], from[1] - bend], [to[0], to[1] + bend], to];
  });
}

const mix = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** 길의 앞부분(0~t)과 뒷부분(t~1) */
export function splitCurve([p0, p1, p2, p3]: Curve, t: number): [Curve, Curve] {
  const a = mix(p0, p1, t);
  const b = mix(p1, p2, t);
  const c = mix(p2, p3, t);
  const d = mix(a, b, t);
  const e = mix(b, c, t);
  const f = mix(d, e, t);
  return [
    [p0, a, d, f],
    [f, e, c, p3],
  ];
}

export const pointAt = (curve: Curve, t: number): Point => splitCurve(curve, t)[0][3];

/** 길의 방향(도). 위쪽이 0 */
export function angleAt(curve: Curve, t: number): number {
  const [x0, y0] = pointAt(curve, Math.max(0, t - 0.01));
  const [x1, y1] = pointAt(curve, Math.min(1, t + 0.01));
  return (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI + 90;
}

const n = (v: number) => Number(v.toFixed(1));
export const toPath = ([p0, p1, p2, p3]: Curve) => `M${p0.map(n)} C${p1.map(n)} ${p2.map(n)} ${p3.map(n)}`;

/** 다음 거점으로 가는 길 위에서 캐릭터가 서는 자리 */
const WALKING_AT = 0.47;

/** 지금까지 걸어온 길과 캐릭터 자리. lastPassed는 마지막으로 지난 거점 번호(없으면 -1) */
export function layoutProgress(nodes: Point[], roads: Curve[], lastPassed: number): { walked: Curve[]; character: Point } {
  if (lastPassed < 0) return { walked: [], character: [nodes[0][0] + 84, nodes[0][1] + 14] };
  if (lastPassed >= nodes.length - 1) {
    const [x, y] = nodes[nodes.length - 1];
    return { walked: roads, character: [x - 84, y + 18] };
  }
  const half = splitCurve(roads[lastPassed], WALKING_AT)[0];
  return { walked: [...roads.slice(0, lastPassed), half], character: half[3] };
}
