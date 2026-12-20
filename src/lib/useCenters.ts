"use client";

import { useEffect, useState } from "react";
import { careStore, mergeCenters, SAMPLE_CENTERS, withPlaces, type CareCenter, type KakaoPlace } from "./care";
import { CARE_PLACES } from "./route";
import { useStore } from "./useStore";

interface Loaded {
  centers: CareCenter[];
  isSample: boolean;
  /** 자료 일부를 불러오지 못했는지 */
  partial: boolean;
}

/** 자치구의 돌봄기관을 공공데이터에서 읽는다. 실패하면 예시로 바꾸고, 예시라는 사실을 함께 알린다 */
export function useCenters(district: string): Loaded | null {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  useEffect(() => {
    const stop = new AbortController();
    fetch(`/api/care/centers?district=${encodeURIComponent(district)}`, { signal: stop.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error(String(res.status));
        const { centers, partial } = (await res.json()) as { centers: CareCenter[]; partial: boolean };
        setLoaded({ centers, isSample: false, partial });
      })
      .catch(() => {
        if (!stop.signal.aborted) setLoaded({ centers: SAMPLE_CENTERS, isSample: true, partial: false });
      });
    return () => stop.abort();
  }, [district]);
  return loaded;
}

/** 학교 거점 근처의 기관을 카카오맵에서 찾는다. 실패하면 빈 목록으로 둔다 */
function usePlaces(): KakaoPlace[] | null {
  const [places, setPlaces] = useState<KakaoPlace[] | null>(null);
  useEffect(() => {
    const stop = new AbortController();
    const { lat, lng } = CARE_PLACES.school;
    fetch(`/api/care/places?lat=${lat}&lng=${lng}`, { signal: stop.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error(String(res.status));
        setPlaces(((await res.json()) as { places: KakaoPlace[] }).places);
      })
      .catch(() => {
        if (!stop.signal.aborted) setPlaces([]);
      });
    return () => stop.abort();
  }, []);
  return places;
}

/** 카카오맵 기관을 기준으로 공공데이터를 붙이고, 기관이 직접 등록한 곳을 더한다 */
export function useAllCenters(district: string): (Loaded & { fromMap: boolean }) | null {
  const loaded = useCenters(district);
  const places = usePlaces();
  const { registered } = useStore(careStore);
  if (!loaded || !places) return null;
  // 카카오맵에서 찾았으면 예시 기관은 빼고 실제 기관만 보여 준다
  const base = places.length > 0 ? withPlaces(loaded.isSample ? [] : loaded.centers, places) : loaded.centers;
  return { ...loaded, isSample: places.length === 0 && loaded.isSample, fromMap: places.length > 0, centers: mergeCenters(base, registered) };
}
