"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./api";
import type { TodayResponse } from "./types";

const POLL_MS = 1500;

/** 오늘 하굣길을 1.5초마다 다시 읽는다. 화면이 숨겨지면 쉬고, 돌아오면 바로 읽는다 */
export function useToday() {
  const [today, setToday] = useState<TodayResponse | null>(null);
  const [error, setError] = useState<Error | null>(null);
  // 늦게 온 예전 응답이 새 응답을 덮지 않게 번호를 매긴다
  const latest = useRef(0);

  const refresh = useCallback(async () => {
    const id = ++latest.current;
    try {
      const next = await api.getToday();
      if (id !== latest.current) return;
      setToday(next);
      setError(null);
    } catch (e) {
      if (id === latest.current) setError(e as Error);
    }
  }, []);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    const loop = async () => {
      if (!document.hidden) await refresh();
      if (!stopped) timer = setTimeout(loop, POLL_MS);
    };
    const onVisible = () => {
      if (!document.hidden) void refresh();
    };
    void loop();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh]);

  return { today, error, refresh };
}
