/**
 * 지자체 화면에 쓰는 동네 집계. 전부 데모 데이터다(가상의 한빛초 4~6학년 62명, 4주).
 * 실제 서비스에서는 아이 이름 없이 거점별, 구간별 숫자만 모인다.
 */

export interface SpotStat {
  id: string;
  name: string;
  kind: string;
  lat: number;
  lng: number;
  /** 4주간 도장 수 */
  taps: number;
}

export interface LegStat {
  id: string;
  from: string;
  to: string;
  /** 평소 걸린 시간(분, 중앙값) */
  typical: number;
  /** 정한 길에서 벗어난 비율. 선택 거점을 건너뛰고 다음 거점을 찍은 경우 */
  offRoute: number;
  /** 평소보다 10분 넘게 늦은 비율 */
  late: number;
  /** 늦음이 몰린 시간대 */
  peak: string;
  note?: string;
}

export const DEMO_KIDS = 62;
export const DEMO_WEEKS = 4;

export const CITY_SPOTS: SpotStat[] = [
  { id: "school", name: "한빛초 정문", kind: "학교 정문", lat: 33.50705, lng: 126.53775, taps: 1104 },
  { id: "crosswalk", name: "스마트횡단보도", kind: "스마트횡단보도", lat: 33.50622, lng: 126.53902, taps: 612 },
  { id: "newpath", name: "학교 담장 안쪽 새 보행로", kind: "새 통학로", lat: 33.5066, lng: 126.5365, taps: 141 },
  { id: "center", name: "다함께돌봄센터", kind: "돌봄센터", lat: 33.50551, lng: 126.54008, taps: 388 },
  { id: "safehouse", name: "아동안전지킴이집", kind: "아동안전지킴이집", lat: 33.50493, lng: 126.54121, taps: 205 },
  { id: "academy", name: "학원가 입구", kind: "학원", lat: 33.50441, lng: 126.54203, taps: 690 },
];

export const CITY_LEGS: LegStat[] = [
  { id: "a", from: "한빛초 정문", to: "다함께돌봄센터", typical: 14, offRoute: 0.18, late: 0.04, peak: "14:40~15:00" },
  {
    id: "b",
    from: "한빛초 정문",
    to: "학원가 입구",
    typical: 19,
    offRoute: 0.46,
    late: 0.09,
    peak: "13:00~13:30",
    note: "스마트횡단보도를 건너뛰고 이면도로로 가는 아이가 많다",
  },
  { id: "c", from: "다함께돌봄센터", to: "학원가 입구", typical: 11, offRoute: 0.12, late: 0.06, peak: "16:20~16:40" },
  {
    id: "d",
    from: "학원가 입구",
    to: "집 현관",
    typical: 17,
    offRoute: 0.31,
    late: 0.15,
    peak: "18:00~18:30",
    note: "해가 진 뒤 귀가 구간. 늦음 비율이 가장 높다",
  },
  {
    id: "e",
    from: "한빛초 정문",
    to: "새 보행로 출구",
    typical: 4,
    offRoute: 0.71,
    late: 0.02,
    peak: "14:40~15:00",
    note: "새 보행로를 지나는 도장이 하교 인원의 29%",
  },
];

export const reportInput = () => ({
  기간: `${DEMO_WEEKS}주`,
  아이수: DEMO_KIDS,
  거점: CITY_SPOTS.map(({ name, kind, taps }) => ({ name, kind, 도장수: taps })),
  구간: CITY_LEGS.map((l) => ({
    구간: `${l.from} → ${l.to}`,
    평소분: l.typical,
    정한길이탈비율: l.offRoute,
    십분이상늦음비율: l.late,
    몰리는시간: l.peak,
    메모: l.note ?? null,
  })),
});
