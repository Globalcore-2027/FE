"use client";

import { useEffect } from "react";
import { useToday } from "@/lib/hooks";
import { alertOf, claim, kakaoStore, markDone, markFailed } from "@/lib/kakao";
import { postAlert } from "@/lib/kakaoApi";
import { settingsStore } from "@/lib/settings";
import { useStore } from "@/lib/useStore";

/** 늦음, 신호 끊김, 도착을 지켜보다가 카카오톡을 한 번씩 보낸다. 화면에는 아무것도 그리지 않는다 */
export default function KakaoAlerts() {
  const { today } = useToday();
  const { friend } = useStore(kakaoStore);
  const { arrivalAlert } = useStore(settingsStore);

  // 조회할 때마다 다시 본다. 실패한 알림도 여기서 다시 보낸다
  useEffect(() => {
    const alert = today && friend && alertOf(today, arrivalAlert);
    if (!alert) return;
    void (async () => {
      if (!(await claim(alert.key))) return;
      const res = await postAlert(alert.kind, friend.uuid);
      if (res.ok) markDone(alert.key);
      else markFailed(alert.key);
    })();
  }, [today, friend, arrivalAlert]);

  return null;
}
