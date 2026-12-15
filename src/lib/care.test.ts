import { expect, it } from "vitest";
import { findCenters } from "./care";

const gap = { from: 760, to: 1000 };
const none = { dropIn: false, free: false, near: false };
const ids = (filter = none, grade = 1) => findCenters(gap, grade, filter).map((c) => c.id);

it("학년이 맞는 기관만 가까운 순서로 보여 준다", () => {
  expect(ids()).toEqual(["a", "b", "c"]);
  expect(ids(none, 5)).toEqual(["a", "b", "d"]);
});

it("조건을 고르면 좁혀진다", () => {
  expect(ids({ ...none, dropIn: true })).toEqual(["a", "c"]);
  expect(ids({ dropIn: true, free: true, near: true })).toEqual(["a"]);
});
