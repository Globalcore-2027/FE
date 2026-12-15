"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { api, ApiError } from "../api";
import type { PassResult, TripSpot } from "../types";
import { judge, type Dwell, type Fix } from "./judge";
import { createPassQueue } from "./passQueue";
import type { PositionSource, SourceError } from "./source";
import { useWakeLock } from "./useWakeLock";

interface Options {
  /** null이면 걷기를 시작하지 않은 상태 */
  source: PositionSource | null;
  spots: TripSpot[];
  /** 켜져 있음 신호를 보내는 간격(ms). 신호가 끊겼다고 보는 15초보다 충분히 짧아야 한다 */
  signalMs?: number;
  onPass: (result: PassResult) => void;
}

/** 위치를 읽어 거점을 판정하고, 지난 거점과 켜져 있음 신호만 서버로 보낸다 */
export function useWalk({ source, spots, signalMs = 5_000, onPass }: Options) {
  const [error, setError] = useState<SourceError | null>(null);
  useWakeLock(source !== null);

  const judgeFix = useEffectEvent((dwell: Dwell | null, fix: Fix) => judge(dwell, fix, spots));
  const finish = useEffectEvent((result: PassResult) => onPass(result));

  useEffect(() => {
    if (!source) return;
    let dwell: Dwell | null = null;
    // 서버가 답하기 전에 같은 거점을 또 보내지 않는다
    const sent = new Set<string>();
    const queue = createPassQueue(
      api.postPass,
      (result) => finish(result),
      (e) => e instanceof ApiError && e.isTemporary,
    );

    const stop = source.start(
      (fix) => {
        setError(null);
        const result = judgeFix(dwell, fix);
        dwell = result.dwell;
        if (result.passed && !sent.has(result.passed)) {
          sent.add(result.passed);
          queue.add({ method: "GPS", spot: result.passed });
        }
      },
      (e) => setError(e),
    );
    return () => {
      stop();
      queue.stop();
    };
  }, [source]);

  // 간격이 바뀌어도 보내지 못한 통과 기록이 지워지지 않게 따로 둔다
  useEffect(() => {
    if (!source) return;
    const signal = () => void api.postSignal().catch(() => {});
    signal();
    const id = setInterval(signal, signalMs);
    return () => clearInterval(id);
  }, [source, signalMs]);

  return { error };
}
