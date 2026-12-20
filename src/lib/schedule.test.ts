import { describe, expect, it, vi } from "vitest";
import { baseMinute, careGap, monthCells, reasonTag, resetDismissal, schoolDay, scheduleStore, setDismissal, weekStart } from "./schedule";

const changed = { "2026-12-16": { minute: 760, reason: "단축수업" } };

describe("schedule", () => {
  it("확인한 변경만 하교 시각에 반영한다", () => {
    expect(schoolDay("2026-12-16", {})?.minute).toBe(880);
    expect(schoolDay("2026-12-16", changed)).toMatchObject({ minute: 760, change: "단축수업" });
  });

  it("주말에는 하교가 없다", () => {
    expect(schoolDay("2026-12-19", {})).toBeNull();
  });

  it("단축수업이면 비는 시간이 늘어난다", () => {
    expect(careGap("2026-12-16", {})).toEqual({ from: 880, to: 1000 });
    expect(careGap("2026-12-16", changed)).toEqual({ from: 760, to: 1000 });
  });

  it("주는 일요일에 시작한다", () => {
    expect(weekStart("2026-12-15")).toBe("2026-12-13");
  });
});

describe("하교 시각 직접 고치기", () => {
  const saved = new Map<string, string>();
  vi.stubGlobal("localStorage", { getItem: (k: string) => saved.get(k) ?? null, setItem: (k: string, v: string) => saved.set(k, v) });
  vi.stubGlobal("window", { addEventListener: () => {}, removeEventListener: () => {} });

  it("고친 시각과 이유를 저장하고, 원래대로 되돌린다", () => {
    expect(setDismissal("2026-12-17", 760, "현장체험학습")).toBe(true);
    expect(schoolDay("2026-12-17", scheduleStore.get().changes)).toMatchObject({ minute: 760, change: "현장체험학습" });
    expect(resetDismissal("2026-12-17")).toBe(true);
    expect(scheduleStore.get().changes["2026-12-17"]).toBeUndefined();
  });

  it("원래 시각과 같게 고치면 변경으로 남기지 않는다", () => {
    setDismissal("2026-12-18", 790, "단축수업");
    setDismissal("2026-12-18", baseMinute("2026-12-18")!, "기타");
    expect(scheduleStore.get().changes["2026-12-18"]).toBeUndefined();
    expect(baseMinute("2026-12-19")).toBeNull();
  });
});

describe("달력 전체 보기", () => {
  it("2026년 12월은 화요일에 시작하고 빈칸까지 7의 배수로 채운다", () => {
    const cells = monthCells(2026, 12);
    expect(cells.slice(0, 3)).toEqual([null, null, "2026-12-01"]);
    expect(cells.length % 7).toBe(0);
    expect(cells.filter(Boolean)).toHaveLength(31);
  });

  it("바뀐 이유를 칸에 들어가는 짧은 말로 줄인다", () => {
    expect(reasonTag("현장체험학습")).toBe("현장체험");
    expect(reasonTag("교직원 연수로 단축수업")).toBe("단축");
    expect(reasonTag("방과후 수업")).toBe("방과후");
    expect(reasonTag("기타")).toBe("변경");
  });
});
