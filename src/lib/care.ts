import type { Minute } from "./types";

export interface CareCenter {
  id: string;
  name: string;
  place: string;
  distanceM: number;
  open: Minute;
  close: Minute;
  grades: [from: number, to: number];
  free: boolean;
  feeNote: string;
  /** 하루만 이용할 수 있는지. ASK는 전화로 물어봐야 한다 */
  dropIn: "YES" | "ASK";
}

/** 시연 동네의 예시 기관. 실제 기관이 아니라 전화번호를 넣지 않았다 */
export const CENTERS: CareCenter[] = [
  { id: "a", name: "○○다함께돌봄센터", place: "집에서 400m", distanceM: 400, open: 780, close: 1140, grades: [1, 6], free: true, feeNote: "무료", dropIn: "YES" },
  { id: "b", name: "○○지역아동센터", place: "학교에서 650m", distanceM: 650, open: 720, close: 1080, grades: [1, 6], free: false, feeNote: "간식비 별도", dropIn: "ASK" },
  { id: "c", name: "○○어린이도서관 돌봄방", place: "학교에서 1.2km", distanceM: 1200, open: 840, close: 1080, grades: [1, 3], free: true, feeNote: "무료", dropIn: "YES" },
  { id: "d", name: "○○청소년센터", place: "집에서 800m", distanceM: 800, open: 840, close: 1260, grades: [4, 6], free: true, feeNote: "무료", dropIn: "YES" },
];

export interface CareFilter {
  dropIn: boolean;
  free: boolean;
  near: boolean;
}

/** 비는 시간과 겹치고 학년이 맞는 기관을 가까운 순서로 고른다 */
export function findCenters(gap: { from: Minute; to: Minute }, grade: number, filter: CareFilter, centers = CENTERS): CareCenter[] {
  return centers
    .filter((c) => c.open < gap.to && c.close > gap.from)
    .filter((c) => grade >= c.grades[0] && grade <= c.grades[1])
    .filter((c) => (!filter.dropIn || c.dropIn === "YES") && (!filter.free || c.free) && (!filter.near || c.distanceM <= 1000))
    .sort((a, b) => a.distanceM - b.distanceM);
}
