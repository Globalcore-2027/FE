"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import SubHeader from "@/components/parent/SubHeader";
import { useToday } from "@/lib/hooks";
import { alertOf, kakaoStore, markSeen, SELF, type KakaoFriend } from "@/lib/kakao";
import { disconnect, getFriends, postAlert } from "@/lib/kakaoApi";
import { settingsStore } from "@/lib/settings";
import { useStore } from "@/lib/useStore";

const RESULT: Record<string, string> = {
  cancel: "카카오톡 연결을 취소했어요.",
  scope: "카카오톡 메시지 전송에 동의해야 알림을 보낼 수 있어요.",
  fail: "카카오톡에 연결하지 못했어요. 다시 해 주세요.",
};

const CANNOT_SAVE = "이 브라우저에 저장할 수 없어요. 일반 창에서 열어 주세요.";

type Link = { state: "LOADING" | "OFF" | "LOGIN" } | { state: "ERROR"; message: string } | { state: "ON"; friends: KakaoFriend[] };

async function readLink(justConnected: boolean): Promise<Link> {
  const res = await getFriends();
  if (res.ok) {
    const { friend } = kakaoStore.get();
    const listed = friend && res.data.friends.some((f) => f.uuid === friend.uuid);
    // 방금 다시 연결했으면 다른 계정일 수 있어 받을 사람을 새로 고르게 한다. 나에게 보내기는 계정마다 받는 곳이 다르다
    if (friend && justConnected) kakaoStore.set({ friend: null });
    // 친구 목록을 읽지 못했을 때(limited)는 고른 친구를 지우지 않고 그대로 보여 준다
    else if (friend && !listed && !res.data.limited) kakaoStore.set({ friend: null });
    else if (friend && !listed) return { state: "ON", friends: [...res.data.friends, friend] };
    return { state: "ON", friends: res.data.friends };
  }
  if (res.status === 503) return { state: "OFF" };
  if (res.status === 401) return { state: "LOGIN" };
  return { state: "ERROR", message: res.message };
}

function KakaoSettings() {
  const result = useSearchParams().get("result") ?? "";
  const { today } = useToday();
  const { friend } = useStore(kakaoStore);
  const { arrivalAlert } = useStore(settingsStore);
  const [link, setLink] = useState<Link>({ state: "LOADING" });
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);

  const load = useCallback((justConnected = false) => readLink(justConnected).then(setLink), []);
  useEffect(() => {
    void load(result === "ok");
    // 새로고침할 때마다 받을 사람이 지워지지 않게 결과 표시를 주소에서 뺀다
    if (result === "ok") window.history.replaceState(null, "", "/parent/me/kakao");
  }, [load, result]);

  function choose(next: KakaoFriend) {
    // 고르기 전에 이미 일어난 일은 보호자가 화면에서 보고 있으니 보내지 않는다
    const now = today && alertOf(today, true);
    if (now) void markSeen(now.key);
    setNote(kakaoStore.set({ friend: next }) ? "" : CANNOT_SAVE);
  }

  async function test() {
    if (!friend) return;
    setSending(true);
    const res = await postAlert("TEST", friend.uuid);
    setSending(false);
    const sentTo = friend.uuid === SELF.uuid ? "카카오톡 나와의 채팅으로" : `${friend.name}님에게`;
    setNote(res.ok ? `${sentTo} 보냈어요. 카카오톡을 확인해 주세요.` : res.message);
    if (!res.ok && res.status === 401) void load(false);
  }

  async function leave() {
    const res = await disconnect();
    if (!res.ok) return setNote(res.message);
    kakaoStore.set({ friend: null });
    setNote("카카오톡 연결을 끊었어요.");
    setLink({ state: "LOGIN" });
  }

  return (
    <main className="p-page is-sub">
      <SubHeader title="카카오톡 알림" back="/parent/me" />
      <div>
        <h2 className="p-title">
          늦거나 도착하면
          <br />
          카카오톡으로 알려요
        </h2>
        <p className="p-desc">
          메시지에는 아이 이름과 장소를 적지 않아요.
          <br />
          이 기기에서 세이프 루트를 열어 두면 보내요.
        </p>
      </div>
      {RESULT[result] && link.state !== "ON" && (
        <p className="p-notice" role="alert">
          {RESULT[result]}
        </p>
      )}
      {link.state === "LOADING" && (
        <p className="p-sub" role="status">
          연결을 확인하고 있어요
        </p>
      )}
      {link.state === "OFF" && <p className="p-notice">아직 카카오톡을 연결할 수 없어요.</p>}
      {link.state === "ERROR" && (
        <>
          <p className="p-notice" role="alert">
            {link.message}
          </p>
          <button type="button" className="p-button is-bottom" onClick={() => void load(false)}>
            다시 확인하기
          </button>
        </>
      )}
      {link.state === "LOGIN" && (
        // 다른 사이트로 나가는 길이라 화면 안 이동(Link)을 쓰지 않는다
        <a className="p-button is-kakao is-bottom" href="/api/kakao/login">
          카카오톡 연결하기
        </a>
      )}
      {link.state === "ON" && (
        <>
          <fieldset className="p-options">
            <legend className="p-group">알림 받을 사람</legend>
            {link.friends.map((f) => (
              <label key={f.uuid} className="p-option">
                <input type="radio" name="friend" checked={friend?.uuid === f.uuid} onChange={() => choose(f)} />
                <span>
                  <strong>{f.name}</strong>
                </span>
                <b>{friend?.uuid === f.uuid ? "받아요" : "고르기"}</b>
              </label>
            ))}
            <p className="p-desc">
              나에게 보내기는 지금 연결한 카카오 계정의
              <br />
              나와의 채팅으로 와요. 보호자 계정으로 연결해 주세요.
            </p>
          </fieldset>
          <div className="p-form is-outlined">
            <label>
              도착했을 때
              <select value={arrivalAlert ? "on" : "off"} onChange={(e) => setNote(settingsStore.set({ arrivalAlert: e.target.value === "on" }) ? "" : CANNOT_SAVE)}>
                <option value="on">알려 주기</option>
                <option value="off">알리지 않기</option>
              </select>
            </label>
          </div>
          <div className="p-bottom">
            <button type="button" className="p-button" disabled={!friend || sending} onClick={() => void test()}>
              {sending ? "보내고 있어요" : "시험으로 보내기"}
            </button>
            <button type="button" className="p-text-button" onClick={() => void leave()}>
              카카오톡 연결 끊기
            </button>
          </div>
        </>
      )}
      <p className="p-desc" role="status">
        {note}
      </p>
    </main>
  );
}

export default function KakaoPage() {
  return (
    <Suspense>
      <KakaoSettings />
    </Suspense>
  );
}
