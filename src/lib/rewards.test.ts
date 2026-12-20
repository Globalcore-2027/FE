import { expect, it } from "vitest";
import { exchangeCode, promiseTextOf, REWARDS, rewardOf } from "./rewards";

it("거점 보상은 실제 거점 코드에 묶인다", () => {
  expect(REWARDS.filter((r) => r.spot).map((r) => r.spot)).toEqual(["store", "center"]);
  expect(rewardOf("없는 보상")).toBeNull();
});

it("약속 글에 제휴처와 보상을 함께 적는다", () => {
  expect(promiseTextOf(rewardOf("store-milk")!)).toBe("안심지킴이 편의점에서 우유 한 개");
});

it("교환 코드는 같은 보상과 날짜면 같고, 다르면 바뀐다", () => {
  const code = exchangeCode("store-milk", "2026-12-20");
  expect(code).toMatch(/^SR-[0-9A-Z]{6}$/);
  expect(exchangeCode("store-milk", "2026-12-20")).toBe(code);
  expect(exchangeCode("store-milk", "2026-12-21")).not.toBe(code);
});
