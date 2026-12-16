"use client";

import Link from "next/link";
import { useState } from "react";
import { ForwardIcon } from "@/components/common/Icons";
import { useToday } from "@/lib/hooks";
import { kakaoStore } from "@/lib/kakao";
import { settingsStore, toPhone } from "@/lib/settings";
import { useStore } from "@/lib/useStore";

export default function MePage() {
  const { today } = useToday();
  const settings = useStore(settingsStore);
  const { friend } = useStore(kakaoStore);
  const [failed, setFailed] = useState(false);
  const set: typeof settingsStore.set = (patch) => {
    const saved = settingsStore.set(patch);
    setFailed(!saved);
    return saved;
  };

  return (
    <main className="p-page is-tab">
      <h1 className="p-title">마이</h1>
      {failed && (
        <p className="p-notice" role="alert">
          이 브라우저에 저장할 수 없어요. 비공개 창이면 일반 창에서 열어 주세요.
        </p>
      )}
      <section>
        <h2 className="p-group">{today ? `${today.child.name} · 초등 ${today.child.grade}학년` : "아이"}</h2>
        <div className="p-form">
          <label>
            아이 전화번호
            <input type="tel" inputMode="tel" autoComplete="off" placeholder="010-0000-0000" value={settings.childPhone} onChange={(e) => set({ childPhone: toPhone(e.target.value) })} />
          </label>
          <label>
            보호자 전화번호
            <input type="tel" inputMode="tel" autoComplete="off" placeholder="010-0000-0000" value={settings.parentPhone} onChange={(e) => set({ parentPhone: toPhone(e.target.value) })} />
          </label>
        </div>
      </section>
      <section>
        <h2 className="p-group">별 약속</h2>
        <div className="p-form">
          <label>
            약속
            <input type="text" maxLength={20} placeholder="주말에 도서관 가기" value={settings.promiseText} onChange={(e) => set({ promiseText: e.target.value })} />
          </label>
          <label>
            모을 별
            <select value={settings.promiseGoal} onChange={(e) => set({ promiseGoal: Number(e.target.value) })}>
              {[100, 200, 300, 500].map((n) => (
                <option key={n} value={n}>
                  {n}개
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>
      <section>
        <h2 className="p-group">알림과 보안</h2>
        <div className="p-form">
          <label>
            늦음으로 볼 시간
            <select value={settings.alertAfterMin} onChange={(e) => set({ alertAfterMin: Number(e.target.value) })}>
              {[5, 10, 15, 20].map((n) => (
                <option key={n} value={n}>
                  {n}분 넘게 늦으면
                </option>
              ))}
            </select>
          </label>
          <Link href="/parent/me/kakao">
            카카오톡 알림
            <span>
              {friend ? friend.name : "연결하기"}
              <ForwardIcon />
            </span>
          </Link>
          <Link href="/pin?change=1">
            PIN 번호 정하기
            <ForwardIcon />
          </Link>
        </div>
      </section>
      <p className="p-desc">
        여기 적은 내용은 이 기기에만 저장돼요.
        <br />
        아이가 움직인 위치는 저장하지 않아요.
      </p>
    </main>
  );
}
