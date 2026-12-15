"use client";

import { useEffect } from "react";

/** 걷는 동안 화면이 꺼지지 않게 한다. 화면이 꺼지면 웹앱은 위치를 읽지 못한다 */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let stopped = false;

    const acquire = async () => {
      if (document.hidden) return;
      try {
        const next = await navigator.wakeLock.request("screen");
        // 요청이 겹치면 먼저 잡은 잠금이 남지 않게 푼다
        await lock?.release();
        lock = next;
        if (stopped) await next.release();
      } catch {
        // 배터리 절약 모드 등으로 거절되면 화면이 꺼질 수 있다. 다시 켜면 또 시도한다
      }
    };
    // 다른 앱에 다녀오면 잠금이 풀린다
    document.addEventListener("visibilitychange", acquire);
    void acquire();
    return () => {
      stopped = true;
      document.removeEventListener("visibilitychange", acquire);
      void lock?.release();
    };
  }, [active]);
}
