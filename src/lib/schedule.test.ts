import { describe, expect, it } from "vitest";
import { careGap, schoolDay, weekStart } from "./schedule";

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
