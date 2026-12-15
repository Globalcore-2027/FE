import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { judge, type Dwell } from "./judge";
import { SimSource } from "./sim";

const path = [0, 200, 400].map((m) => ({ lat: 37.6 + m / 111_195, lng: 127.01 }));

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

function follow(source: SimSource) {
  const spots = path.map((p, i) => ({ ...p, code: `s${i}`, radiusM: 40, state: "LOCKED" as "LOCKED" | "PASSED" }));
  const passed: string[] = [];
  let dwell: Dwell | null = null;
  const stop = source.start((fix) => {
    const r = judge(dwell, fix, spots);
    dwell = r.dwell;
    if (r.passed) {
      passed.push(r.passed);
      spots.find((s) => s.code === r.passed)!.state = "PASSED";
    }
  });
  return { passed, stop };
}

it("모의 이동이 실제 판정을 거쳐 모든 거점을 순서대로 지난다", () => {
  const { passed, stop } = follow(new SimSource(path));
  vi.advanceTimersByTime(30_000);
  stop();
  expect(passed).toEqual(["s0", "s1", "s2"]);
});

it("멈추면 다음 거점에 가지 않고, 다시 걸으면 이어서 간다", () => {
  const source = new SimSource(path);
  const { passed, stop } = follow(source);
  vi.advanceTimersByTime(6_000);
  source.setPaused(true);
  vi.advanceTimersByTime(60_000);
  expect(passed).toEqual(["s0"]);
  source.setPaused(false);
  vi.advanceTimersByTime(10_000);
  stop();
  expect(passed).toEqual(["s0", "s1"]);
});
