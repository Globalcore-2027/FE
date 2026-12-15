"use client";

import { useEffect, useState } from "react";
import { SAMPLE_CENTERS, type CareCenter } from "./care";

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
