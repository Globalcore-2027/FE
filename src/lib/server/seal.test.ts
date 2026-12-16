import { expect, it } from "vitest";
import { seal, unseal } from "./seal";

it("잠근 값을 같은 열쇠로만 연다", () => {
  const text = seal({ access: "abc" }, "열쇠");
  expect(text).not.toContain("abc");
  expect(unseal(text, "열쇠")).toEqual({ access: "abc" });
  expect(unseal(text, "다른 열쇠")).toBeNull();
});

it("고쳐지거나 깨진 값은 열지 않는다", () => {
  const text = seal({ access: "abc" }, "열쇠");
  const changed = (text[0] === "A" ? "B" : "A") + text.slice(1);
  expect(unseal(changed, "열쇠")).toBeNull();
  expect(unseal("", "열쇠")).toBeNull();
});
