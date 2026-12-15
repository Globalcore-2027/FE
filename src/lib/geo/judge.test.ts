import { describe, expect, it } from "vitest";
import { judge, type Dwell, type Fix } from "./judge";

const METER = 1 / 111_195; // 위도 1m
const spot = (code: string, northM: number, state: "PASSED" | "SKIPPED" | "NEXT" | "LOCKED") => ({ code, lat: 37.6 + northM * METER, lng: 127.01, radiusM: 40, state });
const SPOTS = [spot("school", 0, "PASSED"), spot("carpet", 200, "NEXT"), spot("store", 400, "LOCKED")];
const fix = (northM: number, sec: number, accuracyM = 10): Fix => ({ lat: 37.6 + northM * METER, lng: 127.01, accuracyM, at: sec * 1000 });

function walk(fixes: Fix[], spots = SPOTS) {
  let dwell: Dwell | null = null;
  const passed: string[] = [];
  for (const f of fixes) {
    const r = judge(dwell, f, spots);
    dwell = r.dwell;
    if (r.passed) passed.push(r.passed);
  }
  return { dwell, passed };
}

describe("judge", () => {
  it("반경 안에 10초 머물면 지난 것으로 본다", () => {
    expect(walk([fix(190, 0), fix(200, 5), fix(205, 10)]).passed).toEqual(["carpet"]);
  });

  it("10초가 안 되면 아직 지나지 않았다", () => {
    expect(walk([fix(190, 0), fix(200, 9)]).passed).toEqual([]);
  });

  it("반경 밖이면 세지 않는다", () => {
    expect(walk([fix(155, 0), fix(155, 20)])).toEqual({ dwell: null, passed: [] });
  });

  it("오차가 큰 위치는 판정에 쓰지 않는다", () => {
    expect(walk([fix(200, 0, 80), fix(200, 20, 80)]).passed).toEqual([]);
  });

  it("한 번 튄 위치는 무시하고 이어서 센다", () => {
    expect(walk([fix(200, 0), fix(300, 4), fix(200, 8), fix(200, 11)]).passed).toEqual(["carpet"]);
  });

  it("두 번 이어서 벗어나면 처음부터 다시 센다", () => {
    expect(walk([fix(200, 0), fix(300, 3), fix(300, 6), fix(200, 9), fix(200, 12)]).passed).toEqual([]);
  });

  it("다른 거점 안으로 한 번 튀어도 머문 시간을 이어서 센다", () => {
    expect(walk([fix(200, 0), fix(400, 4), fix(200, 8), fix(200, 11)]).passed).toEqual(["carpet"]);
  });

  it("다른 거점에 계속 있으면 그 거점으로 옮겨 센다", () => {
    expect(walk([fix(200, 0), fix(400, 4), fix(400, 8), fix(400, 18)]).passed).toEqual(["store"]);
  });

  it("측위가 오래 끊기면 머문 시간을 잇지 않는다", () => {
    expect(walk([fix(200, 0), fix(200, 60)]).passed).toEqual([]);
  });

  it("다음 거점을 놓쳐도 그 뒤 거점은 확인한다", () => {
    expect(walk([fix(400, 0), fix(400, 10)]).passed).toEqual(["store"]);
  });

  it("이미 지난 거점은 다시 보지 않는다", () => {
    expect(walk([fix(0, 0), fix(0, 20)]).passed).toEqual([]);
  });
});
