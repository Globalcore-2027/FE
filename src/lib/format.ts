import type { Minute } from "./types";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

/** 893 → "14:53" */
export const formatTime = (minute: Minute) => `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;

/** "2026-12-15" → "12월 15일 화요일" */
export function formatDate(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return `${m}월 ${d}일 ${WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}요일`;
}

/** 받침에 맞춰 조사를 고른다. josa("서준", "이", "") → "서준이" */
export function josa(word: string, withFinal: string, withoutFinal: string) {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  const hasFinal = code >= 0 && code < 11_172 && code % 28 > 0;
  return word + (hasFinal ? withFinal : withoutFinal);
}
