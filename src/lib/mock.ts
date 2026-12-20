/**
 * 서버 없이 화면을 띄우는 가짜 서버. 응답 모양과 규칙은 BE docs/API.md를 따른다.
 * 상태를 localStorage에 두어 같은 브라우저의 아이 창과 보호자 창이 같은 하루를 본다.
 */
import { clearSent } from "./kakao";
import { GOAL, routeStore, spotsOf, walkMinutes } from "./route";
import { scheduleStore, schoolDay } from "./schedule";
import { settingsStore } from "./settings";
import { promiseTextOf, rewardOf } from "./rewards";
import type { Character, Clock, ClockPatch, Minute, PassMethod, PassRequest, PassResult, TodayResponse, TripSpot, TripStatus } from "./types";

const KEY = "saferoute-mock";
const TODAY = "2026-12-15";
const dismissalToday = (): Minute => schoolDay(TODAY)?.minute ?? 14 * 60 + 40;
const SIGNAL_LOST_SEC = 15;
const PAST_POINTS = 100;

/** 교실에서 학교 정문까지 나오는 시간(분) */
const TO_GATE_MIN = 3;

interface MockState {
  clock: { mode: Clock["mode"]; base: Minute; startedAt: number; running: boolean; speed: number };
  passes: Record<string, { at: Minute; method: PassMethod }>;
  lastSignal: number | null;
  character: Character;
}

const initial = (): MockState => ({
  clock: { mode: "DEMO", base: dismissalToday(), startedAt: 0, running: false, speed: 0.5 },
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

const pointsFor = (code: string) => (code === GOAL ? 20 : 10);

function toToday(state: MockState): TodayResponse {
  const route = spotsOf(routeStore.get().codes);
  const settings = settingsStore.get();
  const minute = nowMinute(state);
  const lastPassed = route.findLastIndex((s) => state.passes[s.code]);
  const arrived = lastPassed === route.length - 1;

  const spots: TripSpot[] = route.map(({ code, name, kind, lat, lng }, i) => {
    const pass = state.passes[code];
    const rest = { code, name, kind, lat, lng, radiusM: 40, order: i + 1 };
    if (pass) return { ...rest, state: "PASSED", passedAt: pass.at, method: pass.method };
    if (i < lastPassed) return { ...rest, state: "SKIPPED" };
    return { ...rest, state: i === lastPassed + 1 ? "NEXT" : "LOCKED" };
  });

  const next = arrived ? null : route[lastPassed + 1];
  const last = route[lastPassed];
  const expectedAt = next && (last ? state.passes[last.code].at + walkMinutes(last, next) : dismissalToday() + TO_GATE_MIN);
  const expected = next && expectedAt !== null ? { spot: next.code, minute: expectedAt, alertAt: expectedAt + settings.alertAfterMin } : null;

  const lastSignalSecAgo = state.lastSignal === null ? null : Math.floor((Date.now() - state.lastSignal) / 1000);
  let status: TripStatus = "WALKING";
  if (arrived) status = "ARRIVED";
  else if (expected && minute > expected.alertAt) status = "LATE";
  else if (lastSignalSecAgo !== null && lastSignalSecAgo > SIGNAL_LOST_SEC) status = "SIGNAL_LOST";
  else if (lastPassed < 0) status = "BEFORE";

  const today = Object.keys(state.passes).reduce((sum, code) => sum + pointsFor(code), 0);
  const clock: Clock = { date: TODAY, minute, mode: state.clock.mode ?? "DEMO", running: state.clock.running, speed: state.clock.speed };
  return {
    clock,
    child: { name: "서준", grade: 1, character: state.character },
    dismissal: { minute: dismissalToday(), source: scheduleStore.get().changes[TODAY] ? "NOTICE" : "NEIS" },
    trip: { status, spots, expected, lastSignalSecAgo },
    points: { today, total: PAST_POINTS + today },
    promise: promiseOf(settings),
  };
}

/** 동네 보상을 골랐으면 그 보상을, 아니면 가족끼리 정한 약속을 쓴다 */
function promiseOf(settings: ReturnType<typeof settingsStore.get>) {
  const reward = rewardOf(settings.promiseRewardId);
  if (reward) return { text: promiseTextOf(reward), goal: reward.stars };
  return settings.promiseText ? { text: settings.promiseText, goal: settings.promiseGoal } : null;
}

export const mockApi = {
  getToday: async () => toToday(load()),

  async postPass(body: PassRequest): Promise<PassResult> {
    const state = load();
    // 가짜 서버에서는 태그 토큰과 거점 코드가 같다
    const spot = body.method === "GPS" ? body.spot : body.tagToken;
    const created = routeStore.get().codes.includes(spot) && !state.passes[spot];
    if (created) {
      state.passes[spot] = { at: nowMinute(state), method: body.method };
      save(state);
    }
    return { spot, created, pointsEarned: created ? pointsFor(spot) : 0, today: toToday(state) };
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
    await clearSent();
  },
};
