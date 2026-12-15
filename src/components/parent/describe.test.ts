import { describe, expect, it } from "vitest";
import type { TodayResponse, TripStatus } from "@/lib/types";
import { describeToday } from "./describe";

function today(status: TripStatus, minute: number, passedCount: number): TodayResponse {
  const names = [
    ["school", "학교 정문", "SCHOOL"],
    ["store", "안심지킴이 편의점", "SAFE_STORE"],
    ["home", "집", "HOME"],
  ] as const;
  return {
    clock: { date: "2026-12-15", minute, mode: "DEMO", running: true, speed: 1 },
    child: { name: "서준", grade: 1, character: "DEER" },
    dismissal: { minute: 880, source: "NEIS" },
    trip: {
      status,
      spots: names.map(([code, name, kind], i) => ({ code, name, kind, lat: 0, lng: 0, radiusM: 40, order: i + 1, state: i < passedCount ? "PASSED" : i === passedCount ? "NEXT" : "LOCKED", passedAt: i < passedCount ? 883 + i * 6 : undefined })),
      expected: passedCount < 3 ? { spot: names[passedCount][0], minute: 896, alertAt: 906 } : null,
      lastSignalSecAgo: 3,
    },
    points: { today: 0, total: 0 },
    promise: null,
  };
}

describe("describeToday", () => {
  it("걷는 중이면 다음 거점과 예상 시각을 말한다", () => {
    const copy = describeToday(today("WALKING", 892, 1));
    expect(copy.message).toEqual(["안심지킴이 편의점", "14:56쯤 지날 것 같아요"]);
    expect(copy.lastPass).toBe("14:43 학교 정문 지남");
  });

  it("늦으면 예상보다 몇 분 늦었는지 말한다", () => {
    const copy = describeToday(today("LATE", 908, 1));
    expect(copy).toMatchObject({ tone: "late", title: "서준이가 평소보다 늦어요", chip: "12분 늦음" });
    expect(copy.message[0]).toBe("안심지킴이 편의점을");
  });

  it("늦으면서 신호도 끊겼으면 둘 다 알린다", () => {
    const late = today("LATE", 908, 1);
    late.trip.lastSignalSecAgo = 40;
    expect(describeToday(late)).toMatchObject({ tone: "late", label: "신호도 끊겼어요" });
  });

  it("신호가 끊기면 늦었다고 단정하지 않는다", () => {
    expect(describeToday(today("SIGNAL_LOST", 892, 1))).toMatchObject({ tone: "lost", chip: "확인 불가" });
  });

  it("도착하면 도착 시각을 말한다", () => {
    const copy = describeToday(today("ARRIVED", 896, 3));
    expect(copy.title).toBe("서준이가 집에 도착했어요");
    expect(copy.message[0]).toBe("14:55에");
  });
});
