import { SPOTS } from "./route";
import type { PassResult } from "./types";

export type StickerResult = "PASSED" | "ALREADY" | "NOT_TODAY" | "UNKNOWN";

/** 스티커를 댄 결과. 오늘 길에 없는 거점과 우리 스티커가 아닌 것을 나눠 알려 준다 */
export function stickerResult({ created, spot, today }: PassResult): StickerResult {
  if (created) return "PASSED";
  if (today.trip.spots.some((s) => s.code === spot)) return "ALREADY";
  return SPOTS.some((s) => s.code === spot) ? "NOT_TODAY" : "UNKNOWN";
}

/** 스티커를 붙이는 설치 거점. 가족 거점은 GPS로만 확인한다 */
export const STICKER_SPOTS = SPOTS.filter((s) => s.type === "INSTALLED");

/** 스티커에 넣는 주소. 가짜 서버에서는 태그 토큰과 거점 코드가 같다 */
export const stickerUrl = (origin: string, code: string) => `${origin}/t/${encodeURIComponent(code)}`;
