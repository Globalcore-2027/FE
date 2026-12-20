"use client";

import { useEffect, useState } from "react";
import type { CareCenter } from "./care";

export interface CenterPhoto {
  src: string;
  /** 사진이 실린 곳. 직접 올린 사진이면 없다 */
  source?: string;
  site?: string;
}

/** 기관 사진. 직접 등록한 곳은 올린 사진을, 공공데이터 기관은 이름으로 찾은 사진을 쓴다. 예시 기관은 찾지 않는다 */
export function useCenterPhoto(center: CareCenter | undefined, district: string, isSample: boolean): CenterPhoto | null {
  const [found, setFound] = useState<{ id: string; photo: CenterPhoto | null } | null>(null);
  const id = center?.id;
  const name = center?.name;
  const skip = !center || isSample || center.self === true;

  useEffect(() => {
    if (skip || !id || !name) return;
    const stop = new AbortController();
    fetch(`/api/care/photo?q=${encodeURIComponent(`${district} ${name}`)}`, { signal: stop.signal })
      .then((res) => res.json() as Promise<{ photo: CenterPhoto | null }>)
      .then(({ photo }) => setFound({ id, photo }))
      .catch(() => {
        if (!stop.signal.aborted) setFound({ id, photo: null });
      });
    return () => stop.abort();
  }, [skip, id, name, district]);

  if (center?.photo) return { src: center.photo };
  return found && found.id === id ? found.photo : null;
}
