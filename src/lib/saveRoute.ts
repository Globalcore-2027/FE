import { api } from "./api";
import { routeStore } from "./route";
import type { TripStatus } from "./types";

/** 아이가 걷는 중에는 길을 바꾸지 않는다. 다음 거점과 예상 시각이 갑자기 달라지기 때문이다 */
export const canEditRoute = (status: TripStatus | undefined) => status === "BEFORE" || status === "ARRIVED";

/** 화면을 열어 둔 사이 아이가 출발했을 수 있어, 저장하기 직전에 상태를 다시 읽는다 */
export async function saveRoute(route: { option: string; codes: string[] }): Promise<string | null> {
  try {
    const { trip } = await api.getToday();
    if (!canEditRoute(trip.status)) return "아이가 걷는 중이에요. 도착한 뒤에 바꿔 주세요.";
  } catch {
    return "지금은 확인할 수 없어요. 잠시 뒤에 다시 해 주세요.";
  }
  return routeStore.set(route) ? null : "저장하지 못했어요. 다시 해 주세요.";
}
