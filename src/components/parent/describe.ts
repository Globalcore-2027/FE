import { formatTime, josa } from "@/lib/format";
import type { TodayResponse } from "@/lib/types";

export type Tone = "ok" | "late" | "lost";

export interface TodayCopy {
  tone: Tone;
  title: string;
  label: string;
  /** 두 줄로 보여 준다 */
  message: [string, string];
  chip: string;
  lastPass: string | null;
}

const SIGNAL_LOST_SEC = 15;

/** 오늘 상태를 보호자가 읽을 문장으로 바꾼다 */
export function describeToday({ clock, child, dismissal, trip }: TodayResponse): TodayCopy {
  const name = josa(child.name, "이", "");
  const spot = trip.spots.find((s) => s.code === trip.expected?.spot);
  const passed = trip.spots.filter((s) => s.state === "PASSED");
  const last = passed.at(-1);
  const lastPass = last ? `${formatTime(last.passedAt!)} ${last.name} 지남` : null;
  const expectedAt = trip.expected ? formatTime(trip.expected.minute) : "";

  switch (trip.status) {
    case "ARRIVED":
      return {
        tone: "ok",
        title: `${name}가 ${last?.kind === "HOME" ? "집에" : `${last?.name}에`} 도착했어요`,
        label: "오늘 하굣길 끝",
        message: [`${formatTime(last!.passedAt!)}에`, "도착했어요"],
        chip: "도착",
        lastPass: `거점 ${trip.spots.length}곳 중 ${passed.length}곳 확인`,
      };
    case "LATE":
      return {
        tone: "late",
        title: `${name}가 평소보다 늦어요`,
        label: (trip.lastSignalSecAgo ?? 0) > SIGNAL_LOST_SEC ? "신호도 끊겼어요" : "다음 거점",
        message: [josa(spot!.name, "을", "를"), "아직 안 지났어요"],
        chip: `${clock.minute - trip.expected!.minute}분 늦음`,
        lastPass,
      };
    case "SIGNAL_LOST":
      return {
        tone: "lost",
        title: `${name} 신호가 끊겼어요`,
        label: "위치를 확인할 수 없어요",
        message: ["폰이 꺼졌거나", "앱이 닫혔을 수 있어요"],
        chip: "확인 불가",
        lastPass,
      };
    case "WALKING":
      return {
        tone: "ok",
        title: `${name}가 집에 가고 있어요`,
        label: "다음 거점",
        message: [spot!.name, `${expectedAt}쯤 지날 것 같아요`],
        chip: trip.lastSignalSecAgo === null ? "카드로 확인 중" : "신호 정상",
        lastPass,
      };
    case "BEFORE":
      return {
        tone: "ok",
        title: dismissal ? `${name}는 ${formatTime(dismissal.minute)}에 끝나요` : `${name}의 하교 시각을 몰라요`,
        label: "하교 전",
        message: ["학교를 나서면", "여기에 알려 드려요"],
        chip: "기다리는 중",
        lastPass,
      };
  }
}
