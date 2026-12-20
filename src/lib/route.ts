import { distanceM, type LatLng } from "./geo/distance";
import { createStore } from "./storage";
import type { SpotKind } from "./types";

export interface Spot extends LatLng {
  code: string;
  name: string;
  kind: SpotKind;
  /** 설치 거점은 NFC와 GPS, 가족 거점은 GPS로만 확인한다 */
  type: "INSTALLED" | "FAMILY";
}

/** 가상 동네의 거점. 좌표는 거리 계산을 위한 예시 값이다 */
export const SPOTS: Spot[] = [
  { code: "school", name: "학교 정문", kind: "SCHOOL", type: "INSTALLED", lat: 37.6, lng: 127.01 },
  { code: "carpet", name: "옐로카펫", kind: "YELLOW_CARPET", type: "INSTALLED", lat: 37.6018, lng: 127.0106 },
  { code: "store", name: "안심지킴이 편의점", kind: "SAFE_STORE", type: "INSTALLED", lat: 37.6031, lng: 127.0128 },
  { code: "park", name: "어린이공원", kind: "PARK", type: "INSTALLED", lat: 37.6047, lng: 127.0136 },
  { code: "center", name: "다함께돌봄센터", kind: "CARE_CENTER", type: "INSTALLED", lat: 37.6024, lng: 127.0146 },
  { code: "grandma", name: "할머니 댁", kind: "FAMILY", type: "FAMILY", lat: 37.6052, lng: 127.0148 },
  { code: "home", name: "집", kind: "HOME", type: "INSTALLED", lat: 37.606, lng: 127.0158 },
];

/** 예시 동네가 있는 자치구. 돌봄기관을 찾을 때 쓴다 */
export const DISTRICT = "성북구";

export const START = "school";
export const GOAL = "home";
/** 돌봄기관까지의 거리를 잴 때 쓰는 학교와 집 */
export const CARE_PLACES = { school: SPOTS.find((s) => s.code === START)!, home: SPOTS.find((s) => s.code === GOAL)! };
export const MIN_SPOTS = 3;
export const MAX_SPOTS = 6;

export interface RouteOption {
  id: string;
  name: string;
  note: string;
  codes: string[];
}

/** 추천 길. 시연 동네의 예시 값이다 */
export const ROUTE_OPTIONS: RouteOption[] = [
  { id: "main", name: "큰길로 가는 길", note: "횡단보도 2곳 · CCTV 5곳 · 안심 편의점 1곳", codes: ["school", "carpet", "store", "park", "home"] },
  { id: "park", name: "돌봄센터 쪽으로 가는 길", note: "횡단보도 1곳 · CCTV 2곳", codes: ["school", "center", "home"] },
];

export const routeStore = createStore("saferoute-route", { option: "main", codes: ROUTE_OPTIONS[0].codes });

const find = (code: string) => SPOTS.find((s) => s.code === code);
export const spotsOf = (codes: string[]) => codes.map(find).filter((s): s is Spot => s !== undefined);

/** 1학년 걸음으로 1분에 40m쯤 걷는다고 본다 */
const CHILD_M_PER_MIN = 40;
export const walkMinutes = (from: LatLng, to: LatLng) => Math.max(1, Math.ceil(distanceM(from, to) / CHILD_M_PER_MIN));

export function routeMinutes(codes: string[]) {
  const path = spotsOf(codes);
  return path.slice(1).reduce((sum, s, i) => sum + walkMinutes(path[i], s), 0);
}

export const removeSpot = (codes: string[], code: string) => (code === START || code === GOAL || codes.length <= MIN_SPOTS ? codes : codes.filter((c) => c !== code));

/** 새 거점을 가장 덜 돌아가는 자리에 끼워 넣는다 */
export function insertSpot(codes: string[], code: string): string[] {
  const spot = find(code);
  if (!spot || codes.includes(code) || codes.length >= MAX_SPOTS) return codes;
  const path = spotsOf(codes);
  let best = 1;
  let bestDetour = Infinity;
  for (let i = 1; i < path.length; i++) {
    const detour = distanceM(path[i - 1], spot) + distanceM(spot, path[i]) - distanceM(path[i - 1], path[i]);
    if (detour < bestDetour) {
      bestDetour = detour;
      best = i;
    }
  }
  return codes.toSpliced(best, 0, code);
}
