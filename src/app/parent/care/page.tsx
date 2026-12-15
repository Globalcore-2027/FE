"use client";

import { useState } from "react";
import { CheckIcon } from "@/components/common/Icons";
import SubHeader from "@/components/parent/SubHeader";
import { findCenters, type CareFilter } from "@/lib/care";
import { formatDate, formatTime } from "@/lib/format";
import { useToday } from "@/lib/hooks";
import { addDays, careGap, scheduleStore } from "@/lib/schedule";
import { useStore } from "@/lib/useStore";

const FILTERS: [keyof CareFilter, string][] = [
  ["dropIn", "하루 이용"],
  ["free", "무료"],
  ["near", "1km 안"],
];

function duration(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h && `${h}시간`, m && `${m}분`].filter(Boolean).join(" ");
}

export default function CarePage() {
  const { today } = useToday();
  const { changes } = useStore(scheduleStore);
  const [filter, setFilter] = useState<CareFilter>({ dropIn: false, free: false, near: false });
  if (!today) return <main className="p-page is-tab" />;

  const date = addDays(today.clock.date, 1);
  const gap = careGap(date, changes);
  const centers = gap ? findCenters(gap, today.child.grade, filter) : [];

  return (
    <main className="p-page is-tab">
      <SubHeader title="틈새돌봄" />
      <section className="p-hero">
        <div className="p-hero__head">내일 · {formatDate(date)}</div>
        <p className="p-title">
          {gap ? (
            <>
              {formatTime(gap.from)}부터 {formatTime(gap.to)}까지
              <br />
              {duration(gap.to - gap.from)}이 비어요
            </>
          ) : (
            "비는 시간이 없어요"
          )}
        </p>
      </section>
      {gap && (
        <>
          <div className="p-filters" role="group" aria-label="조건">
            {FILTERS.map(([key, name]) => (
              <button key={key} type="button" aria-pressed={filter[key]} onClick={() => setFilter({ ...filter, [key]: !filter[key] })}>
                {filter[key] && <CheckIcon />}
                {name}
              </button>
            ))}
          </div>
          <section>
            <h2 className="p-section" aria-live="polite">
              갈 수 있는 곳 {centers.length}
            </h2>
            {centers.length === 0 && <p className="p-desc">조건에 맞는 곳이 없어요. 조건을 하나 빼 보세요.</p>}
            <ul className="p-centers">
              {centers.map((c) => (
                <li key={c.id}>
                  <strong>{c.name}</strong>
                  <small>
                    {c.place} · {formatTime(c.open)} ~ {formatTime(c.close)}
                  </small>
                  <em>
                    {c.dropIn === "YES" ? "하루 이용 가능" : "하루 이용 문의"} · {c.feeNote}
                  </em>
                </li>
              ))}
            </ul>
          </section>
          <p className="p-desc">
            시연을 위한 예시 기관이에요.
            <br />
            실제로는 남은 자리를 전화로 확인해야 해요.
          </p>
        </>
      )}
    </main>
  );
}
