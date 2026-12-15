import { describe, expect, it } from "vitest";
import { insertSpot, MAX_SPOTS, removeSpot, ROUTE_OPTIONS, routeMinutes, spotsOf, walkMinutes } from "./route";

const main = ROUTE_OPTIONS[0].codes;

describe("route", () => {
  it("추가한 거점을 가장 덜 돌아가는 자리에 넣는다", () => {
    expect(insertSpot(main, "grandma")).toEqual(["school", "carpet", "store", "park", "grandma", "home"]);
  });

  it("6개가 넘거나 이미 있으면 넣지 않는다", () => {
    const full = insertSpot(main, "grandma");
    expect(full).toHaveLength(MAX_SPOTS);
    expect(insertSpot(full, "center")).toEqual(full);
    expect(insertSpot(main, "store")).toEqual(main);
  });

  it("출발과 도착은 뺄 수 없고 3개 아래로 줄지 않는다", () => {
    expect(removeSpot(main, "school")).toEqual(main);
    expect(removeSpot(main, "carpet")).toEqual(["school", "store", "park", "home"]);
    expect(removeSpot(["school", "center", "home"], "center")).toEqual(["school", "center", "home"]);
  });

  it("거점 사이 걷는 시간은 거리로 정한다", () => {
    const spots = spotsOf(main);
    expect(spots.slice(1).map((s, i) => walkMinutes(spots[i], s))).toEqual([6, 7, 5, 7]);
    expect(routeMinutes(main)).toBe(25);
    expect(routeMinutes(insertSpot(main, "center"))).toBeGreaterThan(25);
  });
});
