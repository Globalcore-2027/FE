import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ALERT_TEXT, alertOf, canSend, claim, clearSent, hasFailed, isAlertKind, markDone, markFailed, MAX_TRIES, RETRY_MS, sentStore } from "./kakao";
import type { TodayResponse, TripStatus } from "./types";

const today = (status: TripStatus, spot = "HOME") =>
  ({ clock: { date: "2026-12-16" }, trip: { status, expected: status === "ARRIVED" ? null : { spot, minute: 0, alertAt: 0 } } }) as TodayResponse;

beforeEach(() => {
  const saved = new Map<string, string>();
  vi.stubGlobal("localStorage", { getItem: (k: string) => saved.get(k) ?? null, setItem: (k: string, v: string) => saved.set(k, v) });
  vi.stubGlobal("navigator", {});
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("늦음과 신호 끊김은 거점마다, 도착은 하루에 한 번 알린다", () => {
  expect(alertOf(today("BEFORE"), true)).toBeNull();
  expect(alertOf(today("WALKING"), true)).toBeNull();
  expect(alertOf(today("LATE", "PARK"), true)?.key).not.toBe(alertOf(today("LATE"), true)?.key);
  expect(alertOf(today("SIGNAL_LOST"), true)?.kind).toBe("SIGNAL_LOST");
  expect(alertOf(today("ARRIVED"), true)?.kind).toBe("ARRIVED");
});

it("도착 알림은 끌 수 있고 늦음은 끌 수 없다", () => {
  expect(alertOf(today("ARRIVED"), false)).toBeNull();
  expect(alertOf(today("LATE"), false)?.kind).toBe("LATE");
});

it("보내는 중이거나 보낸 알림은 다시 맡지 않는다", async () => {
  expect(await claim("a")).toBe(true);
  expect(await claim("a")).toBe(false);
  markDone("a");
  vi.advanceTimersByTime(RETRY_MS);
  expect(await claim("a")).toBe(false);
});

it("실패하면 간격을 두고 정해진 횟수까지만 다시 보낸다", async () => {
  for (let i = 0; i < MAX_TRIES; i++) {
    expect(await claim("a")).toBe(true);
    markFailed("a");
    vi.advanceTimersByTime(RETRY_MS);
  }
  expect(await claim("a")).toBe(false);
  expect(hasFailed(sentStore.get().records)).toBe(true);
});

it("다시 보내 성공하면 실패 안내를 지운다", async () => {
  await claim("a");
  markFailed("a");
  markDone("a");
  expect(hasFailed(sentStore.get().records)).toBe(false);
});

it("처음부터 다시 하면 알림도 다시 보낼 수 있다", async () => {
  await claim("a");
  clearSent();
  expect(canSend(sentStore.get().records.a, Date.now())).toBe(true);
});

it("정해 둔 종류만 받는다", () => {
  expect(isAlertKind("LATE")).toBe(true);
  expect(isAlertKind("toString")).toBe(false);
  expect(isAlertKind(undefined)).toBe(false);
});

it("메시지에 아이 이름과 장소가 없고 카카오 글자 수 제한을 지킨다", () => {
  for (const text of Object.values(ALERT_TEXT)) {
    expect(text).not.toMatch(/서준|학교|공원|놀이터/);
    expect(text.length).toBeLessThanOrEqual(200);
  }
});
