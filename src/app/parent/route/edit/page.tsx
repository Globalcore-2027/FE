"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CloseIcon, PlusIcon } from "@/components/common/Icons";
import SubHeader from "@/components/parent/SubHeader";
import { GOAL, insertSpot, MAX_SPOTS, MIN_SPOTS, removeSpot, routeStore, SPOTS, spotsOf, START } from "@/lib/route";
import { saveRoute } from "@/lib/saveRoute";
import { useStore } from "@/lib/useStore";

const HOW = { INSTALLED: "NFC와 GPS로 확인", FAMILY: "우리 가족 거점 · GPS로만 확인" };

export default function RouteEditPage() {
  const router = useRouter();
  const saved = useStore(routeStore);
  // 고치기 시작할 때의 길 이름도 같이 들고 있어야 다른 창에서 길을 바꿔도 섞이지 않는다
  const [draft, setDraft] = useState<{ option: string; codes: string[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const { option, codes } = draft ?? saved;
  const change = (next: string[]) => setDraft({ option, codes: next });
  const rest = SPOTS.filter((s) => !codes.includes(s.code));
  const isFull = codes.length >= MAX_SPOTS;

  async function save() {
    const failed = await saveRoute({ option, codes });
    if (failed) setError(failed);
    else router.push("/parent");
  }

  return (
    <main className="p-page is-sub">
      <SubHeader title="지나갈 거점" back="/parent/route" />
      <ol className="p-card-list">
        {spotsOf(codes).map((s) => (
          <li key={s.code}>
            <span>
              <strong>{s.name}</strong>
              <small>{HOW[s.type]}</small>
            </span>
            {s.code === START && <em>출발</em>}
            {s.code === GOAL && <em>도착</em>}
            {s.code !== START && s.code !== GOAL && (
              <button type="button" className="p-icon-button" aria-label={`${s.name} 빼기`} disabled={codes.length <= MIN_SPOTS} onClick={() => change(removeSpot(codes, s.code))}>
                <CloseIcon />
              </button>
            )}
          </li>
        ))}
      </ol>
      {!isFull && rest.length > 0 && (
        <div className="p-soft">
          <button type="button" className="p-soft__head" aria-expanded={adding} onClick={() => setAdding(!adding)}>
            <PlusIcon />
            거점 추가
          </button>
          {adding && (
            <ul>
              {rest.map((s) => (
                <li key={s.code}>
                  <button
                    type="button"
                    onClick={() => {
                      change(insertSpot(codes, s.code));
                      setAdding(false);
                    }}
                  >
                    <strong>{s.name}</strong>
                    <small>{HOW[s.type]}</small>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <p className="p-desc">
        출발과 도착을 포함해 {MIN_SPOTS}개에서 {MAX_SPOTS}개까지 정해요.
        <br />
        아이 지도도 이 순서로 바뀌어요.
      </p>
      {error && (
        <p className="p-notice" role="alert">
          {error}
        </p>
      )}
      <button
        type="button"
        className="p-button is-bottom"
        onClick={() => void save()}
      >
        저장
      </button>
    </main>
  );
}
