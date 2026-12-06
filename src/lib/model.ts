/**
 * 세이프 루트의 데이터 모델과 '평소 리듬' 계산.
 * 데모 아이 1명(서준, 가명)의 지난 4주 도장 기록을 결정적으로 만들어 두고,
 * 오늘 찍힌 도장과 비교해 "다음 도장이 평소보다 늦었는지"를 판단한다.
 * 위치는 추적하지 않는다. 아는 건 "어느 거점에서 몇 시에 카드를 댔는지"뿐이다.
 */

export type SpotId = "school" | "crosswalk" | "center-in" | "center-out" | "safehouse" | "academy" | "home";

export interface Spot {
  id: SpotId;
  name: string;
  /** 거점 종류. 지자체 화면과 거점 단말에 쓴다 */
  kind: string;
  /** 꼭 찍어야 하는 거점. 아니면 미션 점수만 있는 거점(지나가다 찍으면 좋은 곳) */
  required: boolean;
  /** 아이에게 보이는 미션 문구 */
  mission: string;
  lat: number;
  lng: number;
}

/** 데모 동네(가상). 좌표는 제주시 원도심 근처에 둔 예시 값이다 */
export const SPOTS: Spot[] = [
  { id: "school", name: "한빛초 정문", kind: "학교 정문", required: true, mission: "정문에서 카드 찍고 출발하기", lat: 33.50705, lng: 126.53775 },
  { id: "crosswalk", name: "한빛초 앞 스마트횡단보도", kind: "스마트횡단보도", required: false, mission: "신호 보고 횡단보도로 건너기", lat: 33.50622, lng: 126.53902 },
  { id: "center-in", name: "다함께돌봄센터 입구", kind: "돌봄센터 (원래 있던 리더기)", required: true, mission: "센터 도착 도장", lat: 33.50551, lng: 126.54008 },
  { id: "center-out", name: "다함께돌봄센터 입구", kind: "돌봄센터 (원래 있던 리더기)", required: true, mission: "센터에서 학원으로 출발", lat: 33.50551, lng: 126.54008 },
  { id: "safehouse", name: "아동안전지킴이집 문구점", kind: "아동안전지킴이집", required: false, mission: "지킴이집 앞 길로 걷기", lat: 33.50493, lng: 126.54121 },
  { id: "academy", name: "학원 입구", kind: "학원", required: true, mission: "학원 도착 도장", lat: 33.50441, lng: 126.54203 },
  { id: "home", name: "집 현관", kind: "집 현관 스티커", required: true, mission: "집 현관에서 마지막 도장", lat: 33.50312, lng: 126.54361 },
];

export const spotById = (id: SpotId) => SPOTS.find((s) => s.id === id)!;

/** 화요일 하굣길 순서. 데모는 화요일 하루를 보여 준다 */
export const ROUTE: SpotId[] = ["school", "crosswalk", "center-in", "center-out", "safehouse", "academy", "home"];

export const CHILD = { name: "서준", grade: "4학년", card: "서준 카드" } as const;
export const FRIEND = { name: "하린", card: "하린 카드" } as const;

/** 하루 중 분(0~1439). 화면에는 "16:35"처럼 보인다 */
export type Minute = number;

export const fmt = (m: Minute) => {
  const r = Math.round(m);
  return `${String(Math.floor(r / 60) % 24).padStart(2, "0")}:${String(r % 60).padStart(2, "0")}`;
};
export const parseHM = (s: string): Minute | null => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(s.trim());
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};

/* ---------- 지난 4주 기록 (데모) ---------- */

export interface PastDay {
  date: string;
  weekday: number; // 0=일 … 6=토
  stamps: Partial<Record<SpotId, Minute>>;
}

/** 화요일 평소 시각. 여기에 날마다 흔들림을 더해 지난 기록을 만든다 */
const TUESDAY_BASE: Record<SpotId, Minute> = {
  school: 14 * 60 + 40,
  crosswalk: 14 * 60 + 46,
  "center-in": 14 * 60 + 54,
  "center-out": 16 * 60 + 24,
  safehouse: 16 * 60 + 30,
  academy: 16 * 60 + 35,
  home: 18 * 60 + 4,
};

/** 결정적 의사난수 (seed가 같으면 같은 값) */
function rand(seed: number) {
  let t = (seed += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function pastTuesdays(weeks = 4): PastDay[] {
  const days: PastDay[] = [];
  for (let w = 1; w <= weeks; w++) {
    const stamps: Partial<Record<SpotId, Minute>> = {};
    let drift = 0;
    ROUTE.forEach((id, i) => {
      // 구간마다 -2~+3분 정도 흔들리고, 흔들림은 뒤로 쌓인다
      drift += Math.round(rand(w * 31 + i * 7) * 5 - 2);
      // 선택 거점은 가끔 안 찍는다
      const spot = spotById(id);
      if (!spot.required && rand(w * 17 + i) < 0.3) return;
      stamps[id] = TUESDAY_BASE[id] + drift;
    });
    const d = new Date(2026, 11, 8 - 7 * w); // 2026-12-08(화) 기준 지난 화요일들
    days.push({ date: d.toISOString().slice(0, 10), weekday: 2, stamps });
  }
  return days;
}

/* ---------- 평소 리듬 ---------- */

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

export interface Leg {
  from: SpotId;
  to: SpotId;
  /** 가운데 걸린 시간(분) */
  typical: number;
  /** 흩어진 정도(분). 중앙값 절대편차 × 1.4826 */
  spread: number;
  samples: number;
}

/** 꼭 찍는 거점 사이 구간마다 평소 걸린 시간을 계산한다 */
export function learnLegs(history: PastDay[]): Leg[] {
  const req = ROUTE.filter((id) => spotById(id).required);
  const legs: Leg[] = [];
  for (let i = 0; i < req.length - 1; i++) {
    const from = req[i];
    const to = req[i + 1];
    const ds = history
      .map((d) => (d.stamps[from] != null && d.stamps[to] != null ? d.stamps[to]! - d.stamps[from]! : null))
      .filter((x): x is number => x != null);
    if (!ds.length) continue;
    const typical = median(ds);
    const spread = median(ds.map((x) => Math.abs(x - typical))) * 1.4826;
    legs.push({ from, to, typical, spread, samples: ds.length });
  }
  return legs;
}

export function typicalStart(history: PastDay[]): Minute {
  return median(history.map((d) => d.stamps.school).filter((x): x is number => x != null));
}

/* ---------- 오늘 ---------- */

export interface Stamp {
  id: string;
  spot: SpotId;
  at: Minute;
  card: "child" | "friend";
}

export interface Settings {
  /** 1단계(다음 기관에 '아직 안 옴' 표시) 최소 여유(분) */
  minGrace: number;
  /** 1단계 뒤 몇 분 더 지나면 부모 카톡으로 보낼지 */
  parentAfter: number;
  /** 하루 끝 요약을 받을지 */
  dailySummary: boolean;
}

export const DEFAULT_SETTINGS: Settings = { minGrace: 5, parentAfter: 10, dailySummary: true };

export interface Expectation {
  next: SpotId;
  /** 기대 시각 */
  at: Minute;
  /** 1단계가 시작되는 시각 */
  stage1: Minute;
  /** 부모 알림이 가는 시각 */
  stage2: Minute;
  /** 무엇을 기준으로 계산했는지 (화면 설명용) */
  basis: string;
  last?: { spot: SpotId; at: Minute };
}

/**
 * 다음에 꼭 찍어야 할 거점과, 그게 늦었다고 볼 시각을 계산한다.
 * 기준은 '마지막 도장 + 그 구간 평소 걸린 시간'이라서 하루가 통째로 밀린 날도 구간 단위로 판단한다.
 */
export function expectNext(
  today: Stamp[],
  legs: Leg[],
  start: Minute,
  settings: Settings,
): Expectation | null {
  const mine = today.filter((s) => s.card === "child");
  const req = ROUTE.filter((id) => spotById(id).required);
  const done = new Set(mine.map((s) => s.spot));
  const nextIdx = req.findIndex((id) => !done.has(id));
  if (nextIdx === -1) return null;
  const next = req[nextIdx];

  const grace = (spread: number) => Math.max(settings.minGrace, Math.round(spread * 2));

  if (nextIdx === 0) {
    const g = settings.minGrace;
    return {
      next,
      at: start,
      stage1: start + g,
      stage2: start + g + settings.parentAfter,
      basis: `평소 하교 ${fmt(start)}`,
    };
  }
  const prevId = req[nextIdx - 1];
  const prev = [...mine].reverse().find((s) => s.spot === prevId);
  const leg = legs.find((l) => l.from === prevId && l.to === next);
  if (!prev || !leg) return null;
  const at = prev.at + leg.typical;
  const g = grace(leg.spread);
  return {
    next,
    at,
    stage1: at + g,
    stage2: at + g + settings.parentAfter,
    basis: `${spotById(prevId).name} ${fmt(prev.at)} + 평소 ${Math.round(leg.typical)}분`,
    last: { spot: prev.spot, at: prev.at },
  };
}

/** 도장 점수. 시간은 점수에 들어가지 않는다 (빨리 걷기를 부추기지 않으려고) */
export function points(today: Stamp[]) {
  const mine = today.filter((s) => s.card === "child");
  const friend = today.filter((s) => s.card === "friend");
  let total = 0;
  const seen = new Set<SpotId>();
  let together = 0;
  for (const s of mine) {
    if (seen.has(s.spot)) continue;
    seen.add(s.spot);
    total += spotById(s.spot).required ? 10 : 5;
    if (friend.some((f) => f.spot === s.spot && Math.abs(f.at - s.at) <= 3)) {
      total += 5;
      together++;
    }
  }
  return { total, stamps: seen.size, together };
}

export const MAX_POINTS = ROUTE.reduce((n, id) => n + (spotById(id).required ? 10 : 5), 0);
