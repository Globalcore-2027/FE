import { distanceM, type LatLng } from "./geo/distance";
import type { Minute } from "./types";

export interface CareCenter extends LatLng {
  id: string;
  name: string;
  kind: string;
  address: string;
  open: Minute;
  close: Minute;
  free: boolean;
  feeNote: string;
  /** 하루만 이용할 수 있는지. ASK는 전화로 물어봐야 한다 */
  dropIn: "YES" | "ASK";
  /** 일시돌봄 정원. 남은 자리가 아니다 */
  dropInSeats: number | null;
  /** 자료가 마지막으로 바뀐 날 */
  updated: string;
}

/** 공공데이터를 불러오지 못할 때 보여 주는 예시. 실제 기관이 아니다 */
export const SAMPLE_CENTERS: CareCenter[] = [
  { id: "a", name: "○○다함께돌봄센터", kind: "예시", address: "", lat: 37.6035, lng: 127.0135, open: 780, close: 1140, free: true, feeNote: "무료", dropIn: "YES", dropInSeats: 5, updated: "" },
  { id: "b", name: "○○지역아동센터", kind: "예시", address: "", lat: 37.6055, lng: 127.0082, open: 720, close: 1080, free: false, feeNote: "이용료 문의", dropIn: "ASK", dropInSeats: null, updated: "" },
  { id: "c", name: "○○초등돌봄방", kind: "예시", address: "", lat: 37.59, lng: 127.015, open: 840, close: 1080, free: true, feeNote: "무료", dropIn: "YES", dropInSeats: 3, updated: "" },
];

export interface CareFilter {
  dropIn: boolean;
  free: boolean;
  near: boolean;
}

export interface FoundCenter extends CareCenter {
  distanceM: number;
  from: "학교" | "집";
  /** 비는 시간을 처음부터 끝까지 맡길 수 있는지 */
  coversAll: boolean;
}

/** 비는 시간과 겹치는 기관을 학교나 집에서 가까운 순서로 고른다 */
export function findCenters(centers: CareCenter[], gap: { from: Minute; to: Minute }, places: { school: LatLng; home: LatLng }, filter: CareFilter): FoundCenter[] {
  return centers
    .filter((c) => c.open < gap.to && c.close > gap.from)
    .filter((c) => (!filter.dropIn || c.dropIn === "YES") && (!filter.free || c.free))
    .map((c) => {
      const fromSchool = distanceM(places.school, c);
      const fromHome = distanceM(places.home, c);
      return { ...c, distanceM: Math.min(fromSchool, fromHome), from: fromSchool <= fromHome ? ("학교" as const) : ("집" as const), coversAll: c.open <= gap.from && c.close >= gap.to };
    })
    .filter((c) => !filter.near || c.distanceM <= 1000)
    .sort((a, b) => a.distanceM - b.distanceM);
}

/** 432 → "430m", 1234 → "1.2km" */
export const formatDistance = (m: number) => (m < 1000 ? `${Math.max(10, Math.round(m / 10) * 10)}m` : `${(m / 1000).toFixed(1)}km`);
