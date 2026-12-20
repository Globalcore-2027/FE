"use client";

import { useState } from "react";
import { CheckIcon, StarIcon } from "@/components/common/Icons";
import SubHeader from "@/components/parent/SubHeader";
import { useToday } from "@/lib/hooks";
import { exchangeCode, REWARDS, rewardOf } from "@/lib/rewards";
import { settingsStore } from "@/lib/settings";
import { useStore } from "@/lib/useStore";

const GOALS = [100, 200, 300, 500];

/** 별을 모으면 무엇을 받을지 정한다. 가족 약속이나 동네 제휴처 보상 가운데 고른다 */
export default function RewardPage() {
  const { today } = useToday();
  const settings = useStore(settingsStore);
  const [failed, setFailed] = useState(false);
  const reward = rewardOf(settings.promiseRewardId);
  const goal = reward ? reward.stars : settings.promiseGoal;
  const total = today?.points.total ?? 0;
  const left = Math.max(0, goal - total);
  const set = (patch: Partial<typeof settings>) => setFailed(!settingsStore.set(patch));

  return (
    <main className="p-page is-sub">
      <SubHeader title="별 약속" back="/parent/me" />
      <div>
        <h2 className="p-title">
          별을 모으면
          <br />
          무엇을 받을까요
        </h2>
        <p className="p-desc">아이가 거점을 지날 때마다 별이 모여요.</p>
      </div>

      <section className="p-goal" aria-label="모은 별">
        <div className="p-goal__head">
          <span>
            <StarIcon />
            {total}개 모음
          </span>
          <b>{left > 0 ? `${left}개 남음` : "다 모았어요"}</b>
        </div>
        <progress value={Math.min(total, goal)} max={goal} aria-label={`목표 ${goal}개 가운데 ${total}개`} />
        {left === 0 && reward && today && (
          <div className="p-goal__code">
            <small>{reward.partner}에 이 코드를 보여 주세요</small>
            <strong>{exchangeCode(reward.id, today.clock.date)}</strong>
            <small>시연용 코드라 실제로 교환되지 않아요.</small>
          </div>
        )}
      </section>

      <div className="p-segment" role="radiogroup" aria-label="약속 종류">
        <button type="button" role="radio" aria-checked={!reward} onClick={() => set({ promiseRewardId: "" })}>
          가족 약속
        </button>
        <button type="button" role="radio" aria-checked={Boolean(reward)} onClick={() => set({ promiseRewardId: REWARDS[0].id })}>
          동네 보상
        </button>
      </div>

      {reward ? (
        <section aria-labelledby="reward-title">
          <h3 id="reward-title" className="p-group">
            동네 제휴처 보상
          </h3>
          <ul className="p-rewards">
            {REWARDS.map((r) => (
              <li key={r.id}>
                <button type="button" aria-pressed={r.id === reward.id} onClick={() => set({ promiseRewardId: r.id })}>
                  <span className="p-rewards__icon" aria-hidden="true">
                    <StarIcon />
                  </span>
                  <span className="p-rewards__text">
                    <small>
                      {r.partner} · {r.kind}
                    </small>
                    <strong>{r.title}</strong>
                  </span>
                  <span className="p-rewards__stars">별 {r.stars}개</span>
                  <span className="p-rewards__check" aria-hidden="true">
                    <CheckIcon />
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <p className="p-desc">
            제휴처는 시연용 예시예요. 보상 비용은 제휴처가 내고,
            <br />
            아이와 보호자는 동네 가게를 다시 찾아요.
          </p>
        </section>
      ) : (
        <div className="p-form is-outlined">
          <label>
            약속
            <input type="text" maxLength={20} placeholder="주말에 도서관 가기" value={settings.promiseText} onChange={(e) => set({ promiseText: e.target.value })} />
          </label>
          <label>
            모을 별
            <select value={settings.promiseGoal} onChange={(e) => set({ promiseGoal: Number(e.target.value) })}>
              {GOALS.map((n) => (
                <option key={n} value={n}>
                  {n}개
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {failed && (
        <p className="p-notice" role="alert">
          이 브라우저에 저장할 수 없어요. 일반 창에서 열어 주세요.
        </p>
      )}
    </main>
  );
}
