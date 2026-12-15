"use client";

import { createContext, useContext, useState, useSyncExternalStore, type ReactNode } from "react";
import { api } from "@/lib/api";
import { chime, readyChime } from "@/lib/chime";
import { SimSource } from "@/lib/geo/sim";
import { GpsSource, type PositionSource, type SourceError } from "@/lib/geo/source";
import { useWalk } from "@/lib/geo/useWalk";
import { useToday } from "@/lib/hooks";
import type { PassResult, TodayResponse, TripSpot } from "@/lib/types";
import PassCelebration from "./PassCelebration";

interface Walk {
  today: TodayResponse | null;
  loadError: Error | null;
  apply: (today: TodayResponse) => void;
  isWalking: boolean;
  walkError: SourceError | null;
  start: () => Promise<void>;
  /** 모의 이동일 때만 있다 */
  sim: { paused: boolean; toggle: () => void; reset: () => Promise<void> } | null;
}

const WalkContext = createContext<Walk | null>(null);

export function useWalkContext() {
  const walk = useContext(WalkContext);
  if (!walk) throw new Error("WalkProvider 안에서만 쓸 수 있다");
  return walk;
}

const NO_SPOTS: TripSpot[] = [];
const noop = () => () => {};

// 다른 아이 화면으로 옮기면 주소의 ?sim=1이 사라지므로 처음 값을 기억한다
let simRequested = false;
const readSim = () => (simRequested ||= new URLSearchParams(location.search).get("sim") === "1");

/** 걷기를 아이 화면 전체에서 이어 간다. 도와줘나 보물을 봐도 거점 확인이 멈추지 않는다 */
export default function WalkProvider({ children }: { children: ReactNode }) {
  const isSim = useSyncExternalStore(noop, readSim, () => false);
  const { today, error: loadError, refresh, apply } = useToday();
  const [source, setSource] = useState<PositionSource | null>(null);
  const [paused, setPaused] = useState(false);
  const [passed, setPassed] = useState<PassResult | null>(null);

  // 다른 창에서 먼저 도착해도 위치 읽기와 화면 잠금을 끝낸다
  const arrived = today?.trip.status === "ARRIVED";
  const activeSource = arrived ? null : source;

  const { error: walkError } = useWalk({
    source: activeSource,
    spots: today?.trip.spots ?? NO_SPOTS,
    onPass: (result) => {
      apply(result.today);
      if (!result.created) return;
      const isGoal = result.today.trip.status === "ARRIVED";
      chime(isGoal ? [784, 988, 1175, 1568] : undefined);
      setPassed(isGoal ? null : result);
    },
  });

  async function start() {
    if (!today) return;
    readyChime();
    if (!isSim) {
      setSource(new GpsSource());
      return;
    }
    await api.patchClock({ running: true });
    const last = today.trip.spots.findLastIndex((s) => s.state === "PASSED");
    setPaused(false);
    setSource(new SimSource(today.trip.spots, Math.max(0, last)));
  }

  async function reset() {
    setSource(null);
    setPassed(null);
    setPaused(false);
    await api.resetDemo();
    await refresh();
  }

  function toggle() {
    if (!(source instanceof SimSource)) return;
    source.setPaused(!paused);
    setPaused(!paused);
  }

  return (
    <WalkContext value={{ today, loadError, apply, isWalking: activeSource !== null, walkError, start, sim: isSim ? { paused, toggle, reset } : null }}>
      {children}
      {passed && today && <PassCelebration result={passed} character={today.child.character} onClose={() => setPassed(null)} />}
    </WalkContext>
  );
}
