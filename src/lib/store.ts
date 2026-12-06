"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import {
  CHILD,
  DEFAULT_SETTINGS,
  type Minute,
  type Settings,
  type SpotId,
  type Stamp,
  expectNext,
  fmt,
  learnLegs,
  pastTuesdays,
  points,
  spotById,
  typicalStart,
} from "./model";

/**
 * 시연용 공유 상태. 같은 브라우저의 창끼리는 localStorage와 storage 이벤트로 바로 맞춰진다.
 * (왼쪽 창 = 거점 단말, 오른쪽 창 = 부모 카톡)
 * 서버 DB는 이번 범위가 아니다.
 */

export interface ChatMessage {
  id: string;
  at: Minute;
  kind: "late" | "arrived" | "summary" | "schedule" | "info" | "parent";
  title?: string;
  text: string;
  /** 진짜 카카오톡으로도 보낼 메시지 */
  push?: boolean;
}

export interface Clock {
  /** 시작 시각(분) */
  base: Minute;
  /** base를 정한 실제 시각(ms) */
  startedAt: number;
  /** 실제 1초에 흐르는 시연 분 */
  speed: number;
  running: boolean;
}

export interface ScheduleOverride {
  start: Minute;
  note: string;
}

export interface State {
  v: 3;
  dateLabel: string;
  clock: Clock;
  stamps: Stamp[];
  settings: Settings;
  messages: ChatMessage[];
  /** 1단계가 켜진 거점 (다음 기관 화면에 '아직 안 옴') */
  waiting: { spot: SpotId; since: Minute; expected: Minute } | null;
  override: ScheduleOverride | null;
  kakaoSent: string[];
}

const KEY = "saferoute:v3";

export const START_MINUTE = 14 * 60 + 30;

function initial(): State {
  return {
    v: 3,
    dateLabel: "12월 8일 화요일",
    clock: { base: START_MINUTE, startedAt: Date.now(), speed: 1, running: false },
    stamps: [],
    settings: DEFAULT_SETTINGS,
    messages: [
      {
        id: "welcome",
        at: 8 * 60 + 10,
        kind: "info",
        title: "세이프 루트",
        text: `${CHILD.name}의 하굣길을 지켜보고 있어요.\n평소와 다를 때만 알려 드릴게요.`,
      },
    ],
    waiting: null,
    override: null,
    kakaoSent: [],
  };
}

let cache: State | null = null;
const listeners = new Set<() => void>();

function read(): State {
  if (typeof window === "undefined") return initial();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as State;
      if (s.v === 3) return s;
    }
  } catch {
    /* 저장된 값이 깨졌으면 처음부터 */
  }
  return initial();
}

function snapshot(): State {
  cache ??= read();
  return cache;
}

function emit() {
  for (const l of listeners) l();
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    cache = read();
    emit();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

const SERVER_STATE = initial();

export function useAppState(): State {
  return useSyncExternalStore(subscribe, snapshot, () => SERVER_STATE);
}

/** 항상 저장소의 최신 값 위에서 고친다. 다른 창이 방금 쓴 값을 덮지 않으려고 */
export function update(fn: (s: State) => State) {
  const next = fn(read());
  cache = next;
  localStorage.setItem(KEY, JSON.stringify(next));
  emit();
}

export function resetDemo() {
  const s = initial();
  cache = s;
  localStorage.setItem(KEY, JSON.stringify(s));
  emit();
}

/* ---------- 시계 ---------- */

export function clockNow(c: Clock, real = Date.now()): Minute {
  if (!c.running) return c.base;
  return c.base + ((real - c.startedAt) / 1000) * c.speed;
}

export function setClock(patch: Partial<Pick<Clock, "running" | "speed">> & { at?: Minute }) {
  update((s) => {
    const now = clockNow(s.clock);
    return {
      ...s,
      clock: {
        base: patch.at ?? now,
        startedAt: Date.now(),
        speed: patch.speed ?? s.clock.speed,
        running: patch.running ?? s.clock.running,
      },
    };
  });
}

export function useNow(): Minute {
  const s = useAppState();
  const [, tick] = useState(0);
  useEffect(() => {
    if (!s.clock.running) return;
    const t = setInterval(() => tick((n) => n + 1), 250);
    return () => clearInterval(t);
  }, [s.clock.running]);
  return clockNow(s.clock);
}

/* ---------- 리듬 ---------- */

const HISTORY = pastTuesdays(4);
export const LEGS = learnLegs(HISTORY);
export const TYPICAL_START = typicalStart(HISTORY);
export { HISTORY };

export function expectationFor(s: State) {
  return expectNext(s.stamps, LEGS, s.override?.start ?? TYPICAL_START, s.settings);
}

/* ---------- 도장 ---------- */

const addMessage = (s: State, m: ChatMessage): State =>
  s.messages.some((x) => x.id === m.id) ? s : { ...s, messages: [...s.messages, m] };

export function tap(spot: SpotId, card: Stamp["card"]) {
  update((s) => {
    const at = Math.round(clockNow(s.clock));
    const stamp: Stamp = { id: `${spot}-${card}-${at}`, spot, at, card };
    let next: State = { ...s, stamps: [...s.stamps, stamp] };
    if (card !== "child") return next;

    // 기다리던 거점에 도착했으면 1단계를 끄고, 부모에게 이미 알렸다면 도착 소식도 보낸다
    if (s.waiting?.spot === spot) {
      const alerted = s.messages.some((m) => m.id === `late-${spot}-${s.waiting!.since}`);
      next = { ...next, waiting: null };
      if (alerted) {
        next = addMessage(next, {
          id: `arrived-${spot}-${at}`,
          at,
          kind: "arrived",
          title: "도착했어요",
          text: `${CHILD.name}가 ${fmt(at)}에 ${spotById(spot).name}에서 도장을 찍었어요.`,
          push: true,
        });
      }
    }

    if (spot === "home" && s.settings.dailySummary) {
      const p = points(next.stamps);
      next = addMessage(next, {
        id: `summary-${at}`,
        at,
        kind: "summary",
        title: "오늘 하굣길 끝",
        text: `${fmt(at)}에 집 현관 도장을 찍었어요.\n도장 ${p.stamps}개, ${p.total}점을 모았어요.${p.together ? `\n친구와 같이 찍은 곳이 ${p.together}곳이에요.` : ""}`,
        push: true,
      });
    }
    return next;
  });
}

/**
 * 시계가 흐를 때마다 늦음을 확인한다. 어느 창에서 돌아도 같은 id를 만들어서 중복되지 않는다.
 */
export function useWatcher() {
  const s = useAppState();
  const now = useNow();
  useEffect(() => {
    const e = expectationFor(s);
    if (!e) return;
    if (now >= e.stage1 && !s.waiting) {
      update((st) => (st.waiting ? st : { ...st, waiting: { spot: e.next, since: Math.round(e.stage1), expected: Math.round(e.at) } }));
    }
    if (now >= e.stage2 && s.waiting?.spot === e.next) {
      const late = Math.round(now - e.at);
      const last = e.last ? `마지막 도장은 ${fmt(e.last.at)} ${spotById(e.last.spot).name}이에요.` : "오늘 찍힌 도장이 아직 없어요.";
      update((st) =>
        addMessage(st, {
          id: `late-${e.next}-${st.waiting?.since ?? Math.round(e.stage1)}`,
          at: Math.round(now),
          kind: "late",
          title: "평소보다 늦어요",
          text: `${CHILD.name}가 ${spotById(e.next).name}에 아직 도착하지 않았어요.\n평소라면 ${fmt(e.at)}쯤인데 ${late}분 지났어요.\n${last}`,
          push: true,
        }),
      );
    }
  }, [now, s]);
}
