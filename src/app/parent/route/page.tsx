"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ForwardIcon } from "@/components/common/Icons";
import KakaoRouteMap from "@/components/parent/KakaoRouteMap";
import SubHeader from "@/components/parent/SubHeader";
import { useToday } from "@/lib/hooks";
import { ROUTE_OPTIONS, routeMinutes, routeStore } from "@/lib/route";
import { canEditRoute, saveRoute } from "@/lib/saveRoute";
import { useStore } from "@/lib/useStore";

export default function RoutePage() {
  const router = useRouter();
  const saved = useStore(routeStore);
  const { today } = useToday();
  const [picked, setPicked] = useState<string | null>(null);
  const current = ROUTE_OPTIONS.find((r) => r.id === (picked ?? saved.option)) ?? ROUTE_OPTIONS[0];
  const isSaved = current.id === saved.option;
  const onTheWay = today !== null && !canEditRoute(today.trip.status);
  const codesOf = (id: string, codes: string[]) => (id === saved.option ? saved.codes : codes);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    // 같은 길을 다시 고르면 고쳐 둔 거점을 지우지 않는다
    const failed = isSaved ? null : await saveRoute({ option: current.id, codes: current.codes });
    if (failed) {
      setError(failed);
      return;
    }
    router.push("/parent/route/edit");
  }

  return (
    <main className="p-page is-tab">
      <SubHeader title="귀갓길" />
      <div>
        <h2 className="p-title">어느 길로 다니나요?</h2>
        <p className="p-desc">
          예시 동네의 길이에요.
          <br />
          처음에는 아이와 함께 걸어 보세요.
        </p>
      </div>
      <KakaoRouteMap codes={isSaved ? saved.codes : current.codes} others={ROUTE_OPTIONS.filter((r) => r.id !== current.id).map((r) => r.codes)} />
      <fieldset className="p-options">
        <legend className="visually-hidden">추천 길</legend>
        {ROUTE_OPTIONS.map((r) => (
          <label key={r.id} className="p-option">
            <input type="radio" name="route" checked={r.id === current.id} onChange={() => setPicked(r.id)} />
            <span>
              <strong>{r.name}</strong>
              <small>{r.note}</small>
            </span>
            <b>{routeMinutes(codesOf(r.id, r.codes))}분</b>
          </label>
        ))}
      </fieldset>
      {error && (
        <p className="p-notice" role="alert">
          {error}
        </p>
      )}
      {onTheWay ? (
        <p className="p-notice">아이가 걷는 중이에요. 길은 도착한 뒤에 바꿀 수 있어요.</p>
      ) : (
        <button type="button" className="p-button" onClick={() => void save()} disabled={!today}>
          {isSaved ? "지나갈 거점 고치기" : "이 길로 정하기"}
        </button>
      )}
      {onTheWay && (
        <Link className="p-link" href="/parent">
          오늘 하굣길 보기
          <ForwardIcon />
        </Link>
      )}
    </main>
  );
}
