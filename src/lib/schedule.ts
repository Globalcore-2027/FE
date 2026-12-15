import { createStore } from "./storage";
import type { Minute } from "./types";

export interface NoticeChange {
  id: string;
  date: string;
  /** 통신문에 시각이 없으면 null. 보호자가 정해야 반영된다 */
  minute: Minute | null;
  reason: string;
}

/** 요일별 교시와 하교 시각(일~토). 시연 학급의 예시 시간표다 */
const WEEK: ({ lesson: string; minute: Minute } | null)[] = [null, { lesson: "5교시", minute: 880 }, { lesson: "5교시", minute: 880 }, { lesson: "5교시", minute: 880 }, { lesson: "5교시", minute: 880 }, { lesson: "4교시", minute: 830 }, null];

/** 보호자가 데리러 갈 수 있는 시각 */
export const PICKUP: Minute = 16 * 60 + 40;

/** 확인한 변경만 담는다. 통신문에서 읽은 값은 확인 전까지 반영하지 않는다 */
export const scheduleStore = createStore<{ changes: Record<string, { minute: Minute; reason: string }> }>("saferoute-schedule", { changes: {} });

export interface SchoolDay {
  date: string;
  lesson: string;
  minute: Minute;
  change: string | null;
}

const toDate = (date: string) => new Date(`${date}T00:00:00Z`);
export const addDays = (date: string, days: number) => new Date(toDate(date).getTime() + days * 86_400_000).toISOString().slice(0, 10);

/** 그 주의 일요일 */
export const weekStart = (date: string) => addDays(date, -toDate(date).getUTCDay());

export function schoolDay(date: string, changes = scheduleStore.get().changes): SchoolDay | null {
  const base = WEEK[toDate(date).getUTCDay()];
  if (!base) return null;
  const change = changes[date];
  return { date, lesson: base.lesson, minute: change?.minute ?? base.minute, change: change?.reason ?? null };
}

/** 하교부터 보호자가 올 때까지 비는 시간. 1시간이 안 되면 없는 것으로 본다 */
export function careGap(date: string, changes = scheduleStore.get().changes): { from: Minute; to: Minute } | null {
  const day = schoolDay(date, changes);
  return day && PICKUP - day.minute >= 60 ? { from: day.minute, to: PICKUP } : null;
}

/** 통신문 읽기를 연결하기 전까지 쓰는 예시 결과 */
export const SAMPLE_NOTICE: NoticeChange[] = [
  { id: "1216", date: "2026-12-16", minute: 760, reason: "교직원 연수로 단축수업" },
  { id: "1223", date: "2026-12-23", minute: null, reason: "「오전 수업」이라고만 적혀 있어요" },
];
