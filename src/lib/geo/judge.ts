import type { TripSpot } from "../types";
import { GEO } from "./config";
import { distanceM, type LatLng } from "./distance";

export interface Fix extends LatLng {
  accuracyM: number;
  /** 측위 시각(ms) */
  at: number;
}

/** 지금 머물고 있는 거점. 위치는 담지 않는다 */
export interface Dwell {
  spot: string;
  since: number;
  lastInAt: number;
  outs: number;
}

export interface Judgement {
  dwell: Dwell | null;
  /** 방금 지난 것으로 확인된 거점 코드 */
  passed: string | null;
}

type Target = Pick<TripSpot, "code" | "lat" | "lng" | "radiusM" | "state">;

/** 위치 하나를 받아 거점을 지났는지 판단한다. 다음 거점과 그 뒤 거점만 본다 */
export function judge(dwell: Dwell | null, fix: Fix, spots: Target[]): Judgement {
  if (fix.accuracyM > GEO.maxAccuracyM) return { dwell, passed: null };

  const near = spots
    .filter((s) => s.state === "NEXT" || s.state === "LOCKED")
    .map((s) => ({ code: s.code, radiusM: s.radiusM, distance: distanceM(s, fix) }))
    .filter((s) => s.distance <= s.radiusM)
    .sort((a, b) => a.distance - b.distance);
  const staying = near.find((s) => s.code === dwell?.spot);

  // 머물던 거점에서 한 번 벗어난 위치는 다른 거점 안이어도 튄 것으로 보고 넘긴다
  if (dwell && !staying && dwell.outs + 1 < GEO.outsToReset) {
    return { dwell: { ...dwell, outs: dwell.outs + 1 }, passed: null };
  }
  const here = staying ?? near[0];
  if (!here) return { dwell: null, passed: null };

  const continues = dwell?.spot === here.code && fix.at - dwell.lastInAt <= GEO.maxGapMs;
  const since = continues ? dwell.since : fix.at;
  if (fix.at - since >= GEO.dwellMs) return { dwell: null, passed: here.code };
  return { dwell: { spot: here.code, since, lastInAt: fix.at, outs: 0 }, passed: null };
}
