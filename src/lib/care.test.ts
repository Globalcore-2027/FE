import { expect, it } from "vitest";
import { findCenters, formatDistance, SAMPLE_CENTERS } from "./care";

const gap = { from: 760, to: 1000 };
const places = { school: { lat: 37.6, lng: 127.01 }, home: { lat: 37.606, lng: 127.0158 } };
const none = { dropIn: false, free: false, near: false };
const ids = (filter = none, g = gap) => findCenters(SAMPLE_CENTERS, g, places, filter).map((c) => c.id);

it("학교나 집에서 가까운 순서로 보여 준다", () => {
  const found = findCenters(SAMPLE_CENTERS, gap, places, none);
  expect(found.map((c) => c.id)).toEqual(["a", "b", "c"]);
  expect(found[0].from).toBe("집");
});

it("조건을 고르면 좁혀진다", () => {
  expect(ids({ ...none, dropIn: true })).toEqual(["a", "c"]);
  expect(ids({ dropIn: true, free: true, near: true })).toEqual(["a"]);
});

it("비는 시간과 겹치지 않으면 빼고, 전부 맡길 수 있는지 알려 준다", () => {
  expect(ids(none, { from: 1150, to: 1200 })).toEqual([]);
  const found = findCenters(SAMPLE_CENTERS, gap, places, none);
  expect(found.map((c) => c.coversAll)).toEqual([false, true, false]);
});

it("거리를 읽기 쉽게 적는다", () => {
  expect([formatDistance(432), formatDistance(1234)]).toEqual(["430m", "1.2km"]);
});
