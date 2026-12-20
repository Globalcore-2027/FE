import { distanceM, type LatLng } from "./geo/distance";
import { createStore } from "./storage";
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
  /** 기관이 직접 등록한 곳에만 있다 */
  phone?: string;
  intro?: string;
  self?: boolean;
  /** 기관이 올린 사진(줄인 JPEG 데이터 주소) */
  photo?: string;
  /** 카카오맵에만 있는 곳은 운영 시간을 모른다 */
  hoursKnown?: boolean;
  /** 카카오맵 장소 주소 */
  placeUrl?: string;
}

/** 카카오맵에서 찾은 기관 */
export interface KakaoPlace {
  id: string;
  name: string;
  kind: string;
  phone: string;
  address: string;
  lat: number;
  lng: number;
  url: string;
}

/** 이름에서 띄어쓰기와 괄호를 빼서 공공데이터와 카카오맵의 같은 곳을 맞춘다 */
const keyOf = (name: string) => name.replace(/\s|\(.*?\)/g, "");

/** 이름이 달라도 이만큼 가깝고 종류가 같으면 같은 곳으로 본다. 두 자료의 좌표는 수십 m 어긋난다 */
const SAME_PLACE_M = 120;
const kindOf = (text: string) => (text.includes("키움") ? "키움" : text.includes("지역아동") ? "지역아동" : text.includes("다함께") ? "다함께" : "기타");

/** 카카오맵의 기관을 기준으로 두고, 공공데이터에 같은 곳이 있으면 운영 시간과 정원을 붙인다 */
export function withPlaces(centers: CareCenter[], places: KakaoPlace[]): CareCenter[] {
  const used = new Set<string>();
  const fromMap = places.map((p): CareCenter => {
    const known = centers.find((c) => !used.has(c.id) && (keyOf(c.name) === keyOf(p.name) || (distanceM(c, p) <= SAME_PLACE_M && kindOf(c.name + c.kind) === kindOf(p.name + p.kind))));
    if (known) {
      used.add(known.id);
      return { ...known, phone: p.phone || known.phone, address: p.address || known.address, placeUrl: p.url };
    }
    return { id: p.id, name: p.name, kind: p.kind, address: p.address, lat: p.lat, lng: p.lng, open: 0, close: 24 * 60, free: false, feeNote: "이용료 문의", dropIn: "ASK", dropInSeats: null, updated: "", phone: p.phone, placeUrl: p.url, hoursKnown: false };
  });
  return [...fromMap, ...centers.filter((c) => !used.has(c.id))];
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
      return { ...c, distanceM: Math.min(fromSchool, fromHome), from: fromSchool <= fromHome ? ("학교" as const) : ("집" as const), coversAll: c.hoursKnown !== false && c.open <= gap.from && c.close >= gap.to };
    })
    .filter((c) => !filter.near || c.distanceM <= 1000)
    .sort((a, b) => a.distanceM - b.distanceM);
}

/** 432 → "430m", 1234 → "1.2km" */
export const formatDistance = (m: number) => (m < 1000 ? `${Math.max(10, Math.round(m / 10) * 10)}m` : `${(m / 1000).toFixed(1)}km`);

/** 이용 신청에서 고르는 문의 유형 */
export const REQUEST_TYPES = ["하루 이용 신청", "정기 이용 문의", "비용 문의", "방문 상담"] as const;
export type RequestType = (typeof REQUEST_TYPES)[number];

export interface CareRequest {
  id: string;
  centerId: string;
  centerName: string;
  date: string;
  type: RequestType;
  guardian: string;
  phone: string;
  memo: string;
  createdAt: string;
}

/** 기관이 직접 등록한 곳과 보호자가 보낸 신청. 시연 단계라 이 기기에만 저장한다 */
export const careStore = createStore("saferoute-care", { registered: [] as CareCenter[], requests: [] as CareRequest[] });

export const CARE_KINDS = ["다함께돌봄센터", "지역아동센터", "우리동네키움센터", "초등돌봄교실", "기타"] as const;

export interface CenterForm {
  name: string;
  kind: string;
  address: string;
  phone: string;
  open: Minute;
  close: Minute;
  /** 학교에서 걸어서 몇 분인지. 주소로 위치를 찾지 않고 이 값으로 거리를 정한다 */
  walkMin: number;
  dropInSeats: number;
  fee: number;
  intro: string;
  photo: string;
}

/** 걷는 속도(분당 m). 어린이 보행 속도로 잡는다 */
const WALK_M_PER_MIN = 60;

/** 등록 양식을 목록에 쓰는 모양으로 바꾼다. 위치는 학교에서 북쪽으로 걸어서 걸리는 시간만큼 떨어진 곳으로 둔다 */
export function toRegistered(form: CenterForm, school: LatLng, id: string, today: string): CareCenter {
  const meters = form.walkMin * WALK_M_PER_MIN;
  return {
    id,
    name: form.name.trim(),
    kind: form.kind,
    address: form.address.trim(),
    lat: school.lat + meters / 111_000,
    lng: school.lng,
    open: form.open,
    close: form.close,
    free: form.fee === 0,
    feeNote: form.fee === 0 ? "무료" : `하루 ${form.fee.toLocaleString("ko-KR")}원`,
    dropIn: form.dropInSeats > 0 ? "YES" : "ASK",
    dropInSeats: form.dropInSeats > 0 ? form.dropInSeats : null,
    updated: today,
    phone: form.phone,
    intro: form.intro.trim(),
    self: true,
    photo: form.photo || undefined,
  };
}

/** 등록 양식에서 비었거나 맞지 않는 곳. 없으면 null */
export function formProblem(form: CenterForm): string | null {
  if (!form.name.trim()) return "기관 이름을 적어 주세요.";
  if (form.open >= form.close) return "운영 시간을 다시 확인해 주세요.";
  if (!/^0\d{8,10}$/.test(form.phone)) return "전화번호를 숫자로 적어 주세요.";
  return null;
}

/** 공공데이터와 직접 등록한 곳을 합친다. 직접 등록한 곳을 먼저 둔다 */
export const mergeCenters = (loaded: CareCenter[], registered: CareCenter[]) => [...registered, ...loaded.filter((c) => !registered.some((r) => r.id === c.id))];
