/** BE docs/API.md와 같은 이름을 쓴다 */

/** 하루 중 분 (0~1439) */
export type Minute = number;

export type Character = "DEER" | "PUPPY" | "CAT" | "RABBIT" | "PANDA" | "PENGUIN" | "GIRL" | "BOY";
export type SpotKind = "SCHOOL" | "YELLOW_CARPET" | "SAFE_STORE" | "PARK" | "CARE_CENTER" | "ACADEMY" | "FAMILY" | "HOME";
export type SpotState = "PASSED" | "SKIPPED" | "NEXT" | "LOCKED";
export type PassMethod = "GPS" | "NFC_TAG" | "NFC_CARD";
export type TripStatus = "BEFORE" | "WALKING" | "LATE" | "SIGNAL_LOST" | "ARRIVED";

export interface Clock {
  date: string;
  minute: Minute;
  mode: "DEMO" | "REAL";
  running: boolean;
  /** 실제 1초에 흐르는 분 */
  speed: number;
}

export interface TripSpot {
  code: string;
  name: string;
  kind: SpotKind;
  lat: number;
  lng: number;
  radiusM: number;
  order: number;
  state: SpotState;
  passedAt?: Minute;
  method?: PassMethod;
}

export interface Trip {
  status: TripStatus;
  spots: TripSpot[];
  /** 다음 거점의 예상 시각과 늦음 알림이 가는 시각 */
  expected: { spot: string; minute: Minute; alertAt: Minute } | null;
  lastSignalSecAgo: number | null;
}

export interface TodayResponse {
  clock: Clock;
  child: { name: string; grade: number; character: Character };
  dismissal: { minute: Minute; source: "NEIS" | "NOTICE" | "MANUAL" } | null;
  trip: Trip;
  points: { today: number; total: number };
  promise: { text: string; goal: number } | null;
}

export type PassRequest = { method: "GPS"; spot: string } | { method: "NFC_TAG"; tagToken: string };

export interface PassResult {
  spot: string;
  /** 오늘 이미 지난 거점이면 false */
  created: boolean;
  pointsEarned: number;
  today: TodayResponse;
}

export type ClockPatch = Partial<Pick<Clock, "mode" | "running" | "speed" | "minute">>;

/** 모든 응답의 봉투 */
export interface BaseResponse<T> {
  success: boolean;
  code: number;
  message: string;
  errorCode?: string;
  data?: T;
}
