import { createStore } from "./storage";
import type { Minute } from "./types";

export interface NoticeChange {
  id: string;
  date: string;
  /** 통신문에 시각이 없으면 null. 보호자가 정해야 반영된다 */
  minute: Minute | null;
  reason: string;
  /** 그렇게 읽은 통신문 문장 */
  quote: string;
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

/** 하교 시각으로 볼 수 있는 범위 */
export const [EARLIEST, LATEST]: [Minute, Minute] = [11 * 60, 18 * 60];

export function toMinute(time: string): Minute | null {
  if (!/^\d{2}:\d{2}$/.test(time)) return null;
  const minute = Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
  return minute >= EARLIEST && minute <= LATEST ? minute : null;
}

/** 통신문을 읽을 키가 없을 때 쓰는 예시 결과 */
export const SAMPLE_NOTICE: NoticeChange[] = [
  { id: "1216", date: "2026-12-16", minute: 760, reason: "교직원 연수", quote: "교직원 연수로 12시 40분에 하교합니다." },
  { id: "1223", date: "2026-12-23", minute: null, reason: "오전 수업", quote: "23일은 오전 수업만 합니다." },
];

/** 보호자가 고를 수 있는 바뀐 이유 */
export const DISMISSAL_REASONS = ["단축수업", "현장체험학습", "방과후 수업", "기타"] as const;

/** 시간표에 적힌 원래 하교 시각. 수업이 없는 날은 null */
export const baseMinute = (date: string): Minute | null => WEEK[toDate(date).getUTCDay()]?.minute ?? null;

/** 그날 하교 시각을 보호자가 직접 정한다. 원래 시각과 같으면 변경을 지운다. 저장하지 못하면 false */
export function setDismissal(date: string, minute: Minute, reason: string): boolean {
  const changes = { ...scheduleStore.get().changes };
  if (minute === baseMinute(date)) delete changes[date];
  else changes[date] = { minute, reason };
  return scheduleStore.set({ changes });
}

/** 그날 변경을 지워 시간표 시각으로 되돌린다 */
export function resetDismissal(date: string): boolean {
  const changes = { ...scheduleStore.get().changes };
  delete changes[date];
  return scheduleStore.set({ changes });
}

/** 달력 칸에 붙이는 짧은 이유. 「현장체험학습」은 「현장체험」처럼 칸에 들어가게 줄인다 */
export function reasonTag(reason: string): string {
  if (reason.includes("현장체험")) return "현장체험";
  if (reason.includes("단축")) return "단축";
  if (reason.includes("방과후")) return "방과후";
  if (reason.includes("연수")) return "연수";
  if (reason.includes("방학")) return "방학식";
  return "변경";
}

/** 그 달 달력 칸. 앞뒤 빈칸은 null로 채워 일요일부터 시작한다 */
export function monthCells(year: number, month: number): (string | null)[] {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells: (string | null)[] = Array.from({ length: first.getUTCDay() }, () => null);
  for (let d = 1; d <= days; d++) cells.push(`${year}-${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
  while (cells.length % 7) cells.push(null);
  return cells;
}
