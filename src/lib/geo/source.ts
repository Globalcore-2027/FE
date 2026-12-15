import type { Fix } from "./judge";

export type SourceError = "DENIED" | "UNAVAILABLE";

/** 위치를 주는 곳. 실제 GPS와 모의 이동이 같은 모양이라 판정 코드는 둘을 구분하지 않는다 */
export interface PositionSource {
  /** 멈추는 함수를 돌려준다 */
  start(onFix: (fix: Fix) => void, onError: (error: SourceError) => void): () => void;
}

export class GpsSource implements PositionSource {
  start(onFix: (fix: Fix) => void, onError: (error: SourceError) => void) {
    if (!("geolocation" in navigator)) {
      onError("UNAVAILABLE");
      return () => {};
    }
    const id = navigator.geolocation.watchPosition(
      ({ coords, timestamp }) => onFix({ lat: coords.latitude, lng: coords.longitude, accuracyM: coords.accuracy, at: timestamp }),
      (e) => onError(e.code === e.PERMISSION_DENIED ? "DENIED" : "UNAVAILABLE"),
      { enableHighAccuracy: true, maximumAge: 2_000, timeout: 20_000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }
}
