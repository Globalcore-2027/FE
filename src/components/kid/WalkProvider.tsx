"use client";

import { createContext, useContext, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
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
  apply: ReturnType<typeof useToday>["apply"];
  isWalking: boolean;
  walkError: SourceError | null;
  start: () => Promise<void>;
  /** 모의 이동일 때만 있다 */
  sim: { paused: boolean; failed: boolean; toggle: () => void; reset: () => Promise<void> } | null;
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
  const [simFailed, setSimFailed] = useState(false);
  // 시작과 처음부터가 겹치면 나중에 누른 것만 따른다
  const turn = useRef(0);

  // 다른 창에서 먼저 도착해도 위치 읽기와 화면 잠금을 끝낸다
  const arrived = today?.trip.status === "ARRIVED";
  const activeSource = arrived ? null : source;

  const { error: walkError } = useWalk({
    source: activeSource,
    spots: today?.trip.spots ?? NO_SPOTS,
    onPass: (result) => {
      // 통과를 보내는 사이에 바꾼 캐릭터를 예전 값으로 되돌리지 않는다
      apply((now) => ({ ...result.today, child: now?.child ?? result.today.child }));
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
    const mine = ++turn.current;
    try {
      await api.patchClock({ running: true });
    } catch {
      if (mine === turn.current) setSimFailed(true);
      return;
    }
    if (mine !== turn.current) return;
    const last = today.trip.spots.findLastIndex((s) => s.state === "PASSED");
    setSimFailed(false);
    setPaused(false);
    setSource(new SimSource(today.trip.spots, Math.max(0, last)));
  }

  async function reset() {
    const mine = ++turn.current;
    setSource(null);
    setPassed(null);
    setPaused(false);
    try {
      await api.resetDemo();
      setSimFailed(false);
      await refresh();
    } catch {
      if (mine === turn.current) setSimFailed(true);
    }
  }

  function toggle() {
    if (!(source instanceof SimSource)) return;
    source.setPaused(!paused);
    setPaused(!paused);
  }

  return (
    <WalkContext value={{ today, loadError, apply, isWalking: activeSource !== null, walkError, start, sim: isSim ? { paused, failed: simFailed, toggle, reset } : null }}>
      {children}
      <p className="visually-hidden" role="status">
        {arrived ? "도착했어! 오늘 모험 끝" : ""}
      </p>
      {passed && today && <PassCelebration result={passed} character={today.child.character} onClose={() => setPassed(null)} />}
    </WalkContext>
  );
}
