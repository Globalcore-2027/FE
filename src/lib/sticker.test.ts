import { expect, it } from "vitest";
import { STICKER_SPOTS, stickerResult, stickerUrl } from "./sticker";
import type { PassResult } from "./types";

const result = (spot: string, created = false) => ({ spot, created, pointsEarned: 0, today: { trip: { spots: [{ code: "school" }, { code: "home" }] } } }) as PassResult;

it("처음 대면 통과, 다시 대면 이미 받은 것으로 본다", () => {
  expect(stickerResult(result("school", true))).toBe("PASSED");
  expect(stickerResult(result("school"))).toBe("ALREADY");
});

it("오늘 길에 없는 거점과 모르는 스티커를 나눈다", () => {
  expect(stickerResult(result("center"))).toBe("NOT_TODAY");
  expect(stickerResult(result("아무거나"))).toBe("UNKNOWN");
});

it("스티커는 설치 거점에만 붙인다", () => {
  expect(STICKER_SPOTS.map((s) => s.code)).not.toContain("grandma");
  expect(stickerUrl("https://example.test", "school")).toBe("https://example.test/t/school");
});
