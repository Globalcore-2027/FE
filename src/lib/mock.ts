/**
 * 서버 없이 화면을 띄우는 가짜 서버. 응답 모양과 규칙은 BE docs/API.md를 따른다.
 * 상태를 localStorage에 두어 같은 브라우저의 아이 창과 보호자 창이 같은 하루를 본다.
 */
import type { Character, Clock, ClockPatch, Minute, PassMethod, PassRequest, PassResult, SpotKind, TodayResponse, TripSpot, TripStatus } from "./types";

const KEY = "saferoute-mock";
const DISMISSAL: Minute = 14 * 60 + 40;
const ALERT_AFTER = 10;
const SIGNAL_LOST_SEC = 15;
const PAST_POINTS = 100;

interface MockSpot {
  code: string;
  name: string;
  kind: SpotKind;
  lat: number;
  lng: number;
  /** 앞 거점에서 걷는 시간(분) */
  walkMin: number;
}

/** 가상 동네. 좌표는 거리 계산을 위한 예시 값이다 */
const SPOTS: MockSpot[] = [
  { code: "school", name: "학교 정문", kind: "SCHOOL", lat: 37.6, lng: 127.01, walkMin: 3 },
  { code: "carpet", name: "옐로카펫", kind: "YELLOW_CARPET", lat: 37.6018, lng: 127.0106, walkMin: 6 },
  { code: "store", name: "안심지킴이 편의점", kind: "SAFE_STORE", lat: 37.6031, lng: 127.0128, walkMin: 7 },
  { code: "park", name: "어린이공원", kind: "PARK", lat: 37.6047, lng: 127.0136, walkMin: 5 },
  { code: "home", name: "집", kind: "HOME", lat: 37.606, lng: 127.0158, walkMin: 7 },
];

interface MockState {
  clock: { mode: Clock["mode"]; base: Minute; startedAt: number; running: boolean; speed: number };
  passes: Record<string, { at: Minute; method: PassMethod }>;
  lastSignal: number | null;
  character: Character;
}

const initial = (): MockState => ({
  clock: { mode: "DEMO", base: DISMISSAL, startedAt: 0, running: false, speed: 0.5 },
  passes: {},
  lastSignal: null,
  character: "DEER",
});

function load(): MockState {
  try {
    const saved = localStorage.getItem(KEY);
    return saved ? { ...initial(), ...(JSON.parse(saved) as MockState) } : initial();
  } catch {
    return initial();
  }
}

function save(state: MockState) {
  localStorage.setItem(KEY, JSON.stringify(state));
}

function nowMinute({ clock }: MockState): Minute {
  if (clock.mode === "REAL") {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  }
  const flowed = clock.running ? ((Date.now() - clock.startedAt) / 1000) * clock.speed : 0;
  return Math.min(1439, Math.floor(clock.base + flowed));
}

function toToday(state: MockState): TodayResponse {
  const minute = nowMinute(state);
  const lastPassed = SPOTS.findLastIndex((s) => state.passes[s.code]);
  const arrived = lastPassed === SPOTS.length - 1;

  const spots: TripSpot[] = SPOTS.map(({ code, name, kind, lat, lng }, i) => {
    const pass = state.passes[code];
    const rest = { code, name, kind, lat, lng, radiusM: 40, order: i + 1 };
    if (pass) return { ...rest, state: "PASSED", passedAt: pass.at, method: pass.method };
    if (i < lastPassed) return { ...rest, state: "SKIPPED" };
    return { ...rest, state: i === lastPassed + 1 ? "NEXT" : "LOCKED" };
  });

  const next = arrived ? null : SPOTS[lastPassed + 1];
  const from = lastPassed < 0 ? DISMISSAL : state.passes[SPOTS[lastPassed].code].at;
  const expected = next ? { spot: next.code, minute: from + next.walkMin, alertAt: from + next.walkMin + ALERT_AFTER } : null;

  const lastSignalSecAgo = state.lastSignal === null ? null : Math.floor((Date.now() - state.lastSignal) / 1000);
  let status: TripStatus = "WALKING";
  if (arrived) status = "ARRIVED";
  else if (expected && minute > expected.alertAt) status = "LATE";
  else if (lastSignalSecAgo !== null && lastSignalSecAgo > SIGNAL_LOST_SEC) status = "SIGNAL_LOST";
  else if (lastPassed < 0) status = "BEFORE";

  const today = Object.keys(state.passes).reduce((sum, code) => sum + (code === "home" ? 20 : 10), 0);
  const clock: Clock = { date: "2026-12-15", minute, mode: state.clock.mode ?? "DEMO", running: state.clock.running, speed: state.clock.speed };
  return {
    clock,
    child: { name: "서준", grade: 1, character: state.character },
    dismissal: { minute: DISMISSAL, source: "NEIS" },
    trip: { status, spots, expected, lastSignalSecAgo },
    points: { today, total: PAST_POINTS + today },
    promise: { text: "주말에 도서관 가기", goal: 200 },
  };
}

export const mockApi = {
  getToday: async () => toToday(load()),

  async postPass(body: PassRequest): Promise<PassResult> {
    const state = load();
    // 가짜 서버에서는 태그 토큰과 거점 코드가 같다
    const spot = body.method === "GPS" ? body.spot : body.tagToken;
    const created = SPOTS.some((s) => s.code === spot) && !state.passes[spot];
    if (created) {
      state.passes[spot] = { at: nowMinute(state), method: body.method };
      save(state);
    }
    return { spot, created, pointsEarned: created ? (spot === "home" ? 20 : 10) : 0, today: toToday(state) };
  },

  async postSignal() {
    save({ ...load(), lastSignal: Date.now() });
  },

  async putCharacter(character: Character) {
    save({ ...load(), character });
  },

  async patchClock(patch: ClockPatch): Promise<Clock> {
    const state = load();
    state.clock = {
      mode: patch.mode ?? state.clock.mode ?? "DEMO",
      base: patch.minute ?? nowMinute(state),
      startedAt: Date.now(),
      running: patch.running ?? state.clock.running,
      speed: patch.speed ?? state.clock.speed,
    };
    save(state);
    return toToday(state).clock;
  },

  async resetDemo() {
    save({ ...initial(), character: load().character });
  },
};
