import { createStore } from "./storage";
import type { TodayResponse } from "./types";

export interface KakaoFriend {
  uuid: string;
  name: string;
}

/** 로그인한 카카오 계정의 나와의 채팅. 친구 목록 권한이 없어도 보낼 수 있다 */
export const SELF: KakaoFriend = { uuid: "me", name: "나에게 보내기" };

/** 카카오톡에 그대로 보이는 글. 잠금 화면에도 뜨므로 아이 이름과 장소를 넣지 않는다 */
export const ALERT_TEXT = {
  LATE: "하굣길이 예상보다 늦어지고 있어요.\n지금 확인해 주세요.",
  SIGNAL_LOST: "하굣길 신호가 끊겨 확인할 수 없어요.\n지금 확인해 주세요.",
  ARRIVED: "오늘 하굣길이 끝났어요.\n잘 도착했어요.",
  TEST: "카카오톡 알림이 연결됐어요.\n늦거나 도착하면 여기로 알려 드려요.",
};
export type AlertKind = keyof typeof ALERT_TEXT;
export const isAlertKind = (kind: unknown): kind is AlertKind => typeof kind === "string" && Object.hasOwn(ALERT_TEXT, kind);

export interface TripAlert {
  /** 같은 일을 두 번 보내지 않으려고 쓴다 */
  key: string;
  kind: AlertKind;
}

/** 지금 보낼 알림. 늦음과 신호 끊김은 다음 거점마다 한 번씩이다 */
export function alertOf({ clock, trip }: TodayResponse, arrivalAlert: boolean): TripAlert | null {
  const { status, expected } = trip;
  if (status === "ARRIVED") return arrivalAlert ? { key: `${clock.date}:ARRIVED`, kind: "ARRIVED" } : null;
  if (status !== "LATE" && status !== "SIGNAL_LOST") return null;
  return { key: `${clock.date}:${status}:${expected?.spot ?? ""}`, kind: status };
}

interface SendRecord {
  tries: number;
  /** 마지막으로 보내기 시작한 시각(ms) */
  at: number;
  done: boolean;
  /** 한 번이라도 실패했다. 다시 보내 성공하면 done이 된다 */
  failed?: boolean;
}
type Records = Record<string, SendRecord>;

export const MAX_TRIES = 3;
/** 요청 제한 시간보다 길어야 보내는 중인 알림을 또 보내지 않는다 */
export const RETRY_MS = 30_000;

export const canSend = (record: SendRecord | undefined, now: number) => !record || (!record.done && record.tries < MAX_TRIES && now - record.at >= RETRY_MS);

/** 아직 보내지 못한 알림이 있는가 */
export const hasFailed = (records: Records) => Object.values(records).some((r) => !r.done && r.failed);

/** 알림을 받을 친구. 이 기기에만 저장한다 */
export const kakaoStore = createStore("saferoute-kakao", { friend: null as KakaoFriend | null });
export const sentStore = createStore("saferoute-kakao-sent", { records: {} as Records });

/** 여러 창이 한꺼번에 기록을 바꿔도 서로 덮어쓰지 않게 한 번에 하나씩 한다 */
async function locked<T>(work: () => T): Promise<T> {
  return navigator.locks ? navigator.locks.request("saferoute-kakao-sent", work) : work();
}

const write = (key: string, record: SendRecord) => sentStore.set({ records: { ...sentStore.get().records, [key]: record } });

/** 보낼 차례를 맡는다. 아이 창과 보호자 창이 함께 열려 있어도 한 곳만 번호를 받는다 */
export const claim = (key: string): Promise<number | null> =>
  locked(() => {
    const now = Date.now();
    const record = sentStore.get().records[key];
    if (!canSend(record, now)) return null;
    return write(key, { ...record, tries: (record?.tries ?? 0) + 1, at: now, done: false }) ? now : null;
  });

/** 보낸 결과를 적는다. 그사이 처음부터 다시 했거나 다른 창이 다시 맡았으면 적지 않는다 */
export const finish = (key: string, turn: number, sent: boolean) =>
  locked(() => {
    const record = sentStore.get().records[key];
    if (record?.at === turn) write(key, { ...record, done: sent, failed: !sent });
  });

/** 보호자가 이미 본 일은 보낸 것으로 친다 */
export const markSeen = (key: string) => locked(() => write(key, { tries: 0, at: Date.now(), done: true }));

/** 하루를 처음부터 다시 하면 알림도 다시 보낸다 */
export const clearSent = () => locked(() => sentStore.set({ records: {} }));
