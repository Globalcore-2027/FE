"use client";

import { useState } from "react";
import { CheckIcon } from "@/components/common/Icons";
import SubHeader from "@/components/parent/SubHeader";
import { findCenters, formatDistance, type CareFilter } from "@/lib/care";
import { formatDate, formatTime } from "@/lib/format";
import { useToday } from "@/lib/hooks";
import { DISTRICT, GOAL, SPOTS, START } from "@/lib/route";
import { addDays, careGap, scheduleStore } from "@/lib/schedule";
import { useCenters } from "@/lib/useCenters";
import { useStore } from "@/lib/useStore";

const FILTERS: [keyof CareFilter, string][] = [
  ["dropIn", "하루 이용"],
  ["free", "무료"],
  ["near", "1km 안"],
];

const PLACES = { school: SPOTS.find((s) => s.code === START)!, home: SPOTS.find((s) => s.code === GOAL)! };
/** 처음에는 가까운 곳부터 이만큼만 보여 준다 */
const FIRST = 5;

function duration(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h && `${h}시간`, m && `${m}분`].filter(Boolean).join(" ");
}

export default function CarePage() {
  const { today } = useToday();
  const { changes } = useStore(scheduleStore);
  const loaded = useCenters(DISTRICT);
  const [showAll, setShowAll] = useState(false);
  const [filter, setFilter] = useState<CareFilter>({ dropIn: false, free: false, near: false });
  if (!today) return <main className="p-page is-tab" />;

  const date = addDays(today.clock.date, 1);
  const gap = careGap(date, changes);
  const centers = gap && loaded ? findCenters(loaded.centers, gap, PLACES, filter) : [];
  const shown = showAll ? centers : centers.slice(0, FIRST);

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
              {loaded ? `갈 수 있는 곳 ${centers.length}` : "가까운 곳을 찾고 있어요"}
            </h2>
            {loaded && centers.length === 0 && <p className="p-desc">조건에 맞는 곳이 없어요. 조건을 하나 빼 보세요.</p>}
            <ul className="p-centers">
              {shown.map((c) => (
                <li key={c.id}>
                  <strong>{c.name}</strong>
                  <small>
                    {c.from}에서 {formatDistance(c.distanceM)} · {formatTime(c.open)} ~ {formatTime(c.close)}
                  </small>
                  <em>
                    {c.dropInSeats ? `일시돌봄 정원 ${c.dropInSeats}명` : "하루 이용 문의"} · {c.feeNote}
                    {c.coversAll && " · 비는 시간 모두 가능"}
                  </em>
                  {c.address && (
                    <a href={`https://map.kakao.com/link/search/${encodeURIComponent(c.name)}`} target="_blank" rel="noreferrer">
                      카카오맵에서 전화번호 보기
                    </a>
                  )}
                </li>
              ))}
            </ul>
            {centers.length > shown.length && (
              <button type="button" className="p-more" onClick={() => setShowAll(true)}>
                {centers.length - shown.length}곳 더 보기
              </button>
            )}
          </section>
          {loaded?.partial && (
            <p className="p-notice" role="status">
              기관 일부를 불러오지 못했어요. 여기 없는 곳이 더 있을 수 있어요.
            </p>
          )}
          {loaded && (
            <p className="p-desc">
              {loaded.isSample ? "지금은 예시 기관이에요." : `서울 열린데이터광장의 ${DISTRICT} 자료예요.`}
              <br />
              정원은 남은 자리가 아니니 가기 전에 전화해 주세요.
            </p>
          )}
        </>
      )}
    </main>
  );
}
