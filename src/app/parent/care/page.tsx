"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { BackIcon, ClockIcon, DownIcon, ForwardIcon, PeopleIcon, PhoneIcon, PinIcon, PlusIcon } from "@/components/common/Icons";
import { careStore, findCenters, formatDistance, type FoundCenter } from "@/lib/care";
import { formatDate, formatTime } from "@/lib/format";
import { useToday } from "@/lib/hooks";
import { CARE_PLACES as PLACES, DISTRICT } from "@/lib/route";
import { addDays, careGap, scheduleStore } from "@/lib/schedule";
import { useCenterPhoto } from "@/lib/useCenterPhoto";
import { useAllCenters } from "@/lib/useCenters";
import { useStore } from "@/lib/useStore";

/** 종류 칩. 이름에 이 말이 들어 있으면 그 종류로 본다 */
const KINDS = [
  ["전체", ""],
  ["다함께돌봄", "다함께"],
  ["지역아동센터", "지역아동"],
  ["키움센터", "키움"],
] as const;
const SORTS = { distance: "거리순", dropIn: "하루 이용 먼저" } as const;
type Sort = keyof typeof SORTS;

const ALL_DAY = { from: 0, to: 24 * 60 };
const NO_FILTER = { dropIn: false, free: false, near: false };
/** 한 페이지에 보여 줄 기관 수 */
const PAGE_SIZE = 8;

/** 지금 페이지 둘레의 번호만 보여 준다. 화면 폭에 다섯 개까지 */
function pageNumbers(page: number, count: number) {
  const start = Math.max(1, Math.min(page - 2, count - 4));
  return Array.from({ length: Math.min(5, count) }, (_, i) => start + i);
}

function duration(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h && `${h}시간`, m && `${m}분`].filter(Boolean).join(" ");
}

function CenterCard({ center, isSample }: { center: FoundCenter; isSample: boolean }) {
  const photo = useCenterPhoto(center, DISTRICT, isSample);
  return (
    <li>
      <Link href={`/parent/care/${encodeURIComponent(center.id)}`}>
        <span className="p-centers__photo" data-empty={!photo}>
          {/* eslint-disable-next-line @next/next/no-img-element -- 검색 결과 썸네일이라 최적화 서버를 거치지 않는다 */}
          {photo ? <img src={photo.src} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <PeopleIcon />}
        </span>
        <span className="p-centers__body">
          <span className="p-centers__head">
            <strong>
              {center.name}
              {center.self && <span className="p-tag is-green">기관 등록</span>}
            </strong>
            <span className="p-centers__distance">
              <PinIcon />
              {formatDistance(center.distanceM)}
            </span>
          </span>
          <span className="p-centers__meta">
            <ClockIcon />
            {center.hoursKnown === false ? "운영 시간은 전화로 확인" : `학기 중 ${formatTime(center.open)} ~ ${formatTime(center.close)}`}
          </span>
          {center.phone && (
            <span className="p-centers__meta">
              <PhoneIcon />
              {center.phone}
            </span>
          )}
          <em>
            {center.dropInSeats ? `하루 이용 정원 ${center.dropInSeats}명` : "하루 이용 문의"} · {center.feeNote}
            {center.coversAll && " · 비는 시간 모두 가능"}
          </em>
        </span>
      </Link>
    </li>
  );
}

export default function CarePage() {
  const { today } = useToday();
  const { changes } = useStore(scheduleStore);
  const loaded = useAllCenters(DISTRICT);
  const { requests } = useStore(careStore);
  const [page, setPage] = useState(1);
  const listTop = useRef<HTMLHeadingElement>(null);
  const [kind, setKind] = useState<string>("");
  const [sort, setSort] = useState<Sort>("distance");
  if (!today) return <main className="p-page is-tab" />;

  const date = addDays(today.clock.date, 1);
  const gap = careGap(date, changes);
  const found = loaded ? findCenters(loaded.centers, gap ?? ALL_DAY, PLACES, NO_FILTER) : [];
  const centers = found
    .filter((c) => !kind || c.kind.includes(kind) || c.name.includes(kind))
    .sort((a, b) => (sort === "dropIn" ? Number(b.dropIn === "YES") - Number(a.dropIn === "YES") : 0) || a.distanceM - b.distanceM);
  const pageCount = Math.max(1, Math.ceil(centers.length / PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const shown = centers.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  function go(next: number) {
    setPage(next);
    // 새 페이지의 첫 기관부터 보이게 목록 제목으로 올린다
    listTop.current?.scrollIntoView({ block: "start" });
  }

  return (
    <main className="p-page is-tab p-care">
      <header className="p-care__top">
        <span className="p-care__place">
          <PinIcon />
          {DISTRICT} · 학교 근처
        </span>
        <h1 className="p-title">틈새돌봄</h1>
      </header>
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
            "내일은 비는 시간이 없어요"
          )}
        </p>
      </section>
      <section aria-labelledby="care-count">
        <div className="p-care__bar">
          <h2 id="care-count" ref={listTop} className="p-care__count" aria-live="polite">
            {loaded ? (
              <>
                총 <b>{centers.length}</b>곳
              </>
            ) : (
              "가까운 곳을 찾고 있어요"
            )}
          </h2>
          <label className="p-sort">
            <span className="visually-hidden">정렬</span>
            <select value={sort} onChange={(e) => {
                setSort(e.target.value as Sort);
                setPage(1);
              }}>
              {Object.entries(SORTS).map(([key, name]) => (
                <option key={key} value={key}>
                  {name}
                </option>
              ))}
            </select>
            <DownIcon />
          </label>
        </div>
        <div className="p-kinds" role="group" aria-label="기관 종류">
          {KINDS.map(([name, key]) => (
            <button key={name} type="button" aria-pressed={kind === key} onClick={() => {
                setKind(key);
                setPage(1);
              }}>
              {name}
            </button>
          ))}
        </div>
        {loaded && centers.length === 0 && <p className="p-desc">이 종류의 기관이 근처에 없어요. 다른 종류를 골라 보세요.</p>}
        <ul className="p-centers">
          {shown.map((c) => (
            <CenterCard key={c.id} center={c} isSample={loaded?.isSample ?? false} />
          ))}
        </ul>
        {pageCount > 1 && (
          <nav className="p-pages" aria-label="기관 목록 페이지">
            <button type="button" aria-label="이전 페이지" disabled={current === 1} onClick={() => go(current - 1)}>
              <BackIcon />
            </button>
            {pageNumbers(current, pageCount).map((n) => (
              <button key={n} type="button" aria-current={n === current ? "page" : undefined} onClick={() => go(n)}>
                {n}
              </button>
            ))}
            <button type="button" aria-label="다음 페이지" disabled={current === pageCount} onClick={() => go(current + 1)}>
              <ForwardIcon />
            </button>
          </nav>
        )}
      </section>
      {requests.length > 0 && (
        <section id="requests">
          <h2 className="p-section">내 신청 {requests.length}</h2>
          <ul className="p-card-list">
            {requests.map((r) => (
              <li key={r.id}>
                <span>
                  <strong>{r.centerName}</strong>
                  <small>
                    {formatDate(r.date)} · {r.type}
                  </small>
                </span>
                <b className="p-tag is-green">접수</b>
              </li>
            ))}
          </ul>
        </section>
      )}
      <Link className="p-more is-link" href="/parent/care/register">
        <PlusIcon />
        돌봄기관이라면 기관을 등록해 주세요
      </Link>
      {loaded?.partial && (
        <p className="p-notice" role="status">
          기관 일부를 불러오지 못했어요. 여기 없는 곳이 더 있을 수 있어요.
        </p>
      )}
      {loaded && (
        <p className="p-desc">
          {loaded.isSample ? "지금은 예시 기관이에요." : loaded.fromMap ? "카카오맵과 서울 열린데이터광장 자료예요. 사진은 카카오 검색 결과예요." : `서울 열린데이터광장의 ${DISTRICT} 자료예요.`}
          <br />
          정원은 남은 자리가 아니니 가기 전에 전화해 주세요.
        </p>
      )}
    </main>
  );
}
