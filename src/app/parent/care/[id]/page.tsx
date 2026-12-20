"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { BackIcon, ClockIcon, PhoneIcon, PinIcon } from "@/components/common/Icons";
import { careStore, findCenters, formatDistance } from "@/lib/care";
import { formatDate, formatTime } from "@/lib/format";
import { useToday } from "@/lib/hooks";
import { CARE_PLACES as PLACES, DISTRICT } from "@/lib/route";
import { addDays, careGap, scheduleStore } from "@/lib/schedule";
import { useCenterPhoto } from "@/lib/useCenterPhoto";
import { useAllCenters } from "@/lib/useCenters";
import { useStore } from "@/lib/useStore";

const ALL = { dropIn: false, free: false, near: false };

/** 기관 하나의 운영 시간, 위치, 하루 이용 조건을 보여 주고 이용 신청으로 잇는다 */
export default function CareCenterPage() {
  const id = decodeURIComponent(useParams<{ id: string }>().id);
  const { today } = useToday();
  const { changes } = useStore(scheduleStore);
  const { requests } = useStore(careStore);
  const loaded = useAllCenters(DISTRICT);
  const photo = useCenterPhoto(
    loaded?.centers.find((c) => c.id === id),
    DISTRICT,
    loaded?.isSample ?? false,
  );
  if (!today || !loaded) return <main className="p-page is-sub" aria-busy="true" />;

  const date = addDays(today.clock.date, 1);
  const gap = careGap(date, changes);
  // 비는 시간이 없는 날에도 거리는 보여 주려고 하루 전체를 넣는다
  const [center] = findCenters(
    loaded.centers.filter((c) => c.id === id),
    gap ?? { from: 0, to: 24 * 60 },
    PLACES,
    ALL,
  );
  const requested = requests.some((r) => r.centerId === id && r.date >= today.clock.date);

  if (!center) {
    return (
      <main className="p-page is-sub">
        <h1 className="p-title">기관을 찾지 못했어요</h1>
        <p className="p-desc">목록에서 다시 골라 주세요.</p>
        <Link className="p-button is-bottom" href="/parent/care">
          돌봄 목록으로
        </Link>
      </main>
    );
  }

  const services = [
    center.dropInSeats ? `하루 이용 정원 ${center.dropInSeats}명` : "하루 이용은 전화로 문의",
    center.feeNote === "무료" ? "이용료 무료" : `이용료 ${center.feeNote}`,
    `${center.from}에서 걸어서 약 ${Math.max(1, Math.round(center.distanceM / 60))}분`,
  ];

  return (
    <main className="p-page is-sub p-detail">
      <div className="p-detail__band" data-photo={Boolean(photo)}>
        {/* eslint-disable-next-line @next/next/no-img-element -- 검색 결과 썸네일이라 최적화 서버를 거치지 않는다 */}
        {photo && <img src={photo.src} alt="" referrerPolicy="no-referrer" />}
        <Link className="p-detail__back" href="/parent/care" aria-label="돌봄 목록으로">
          <BackIcon />
        </Link>
        <span className="p-tag">{center.kind}</span>
      </div>
      <div>
        <h1 className="p-title">{center.name}</h1>
        <p className="p-desc">
          {center.intro ||
            (center.self ? "기관이 직접 등록한 곳이에요." : center.placeUrl ? "카카오맵에 등록된 초등 돌봄기관이에요." : `서울 열린데이터광장에 있는 ${DISTRICT}의 초등 돌봄기관이에요.`)}
        </p>
      </div>
      <ul className="p-info">
        <li>
          <ClockIcon />
          {center.hoursKnown === false ? "운영 시간은 전화로 확인해 주세요" : `학기 중 ${formatTime(center.open)} ~ ${formatTime(center.close)}`}
        </li>
        <li>
          <PinIcon />
          {center.address || `${center.from}에서 ${formatDistance(center.distanceM)}`}
        </li>
        {center.phone && (
          <li>
            <PhoneIcon />
            <a href={`tel:${center.phone}`}>{center.phone}</a>
          </li>
        )}
      </ul>
      <section>
        <h2 className="p-section">주요 서비스</h2>
        <ul className="p-bullets">
          {services.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </section>
      <section className="p-gapbox">
        <strong>내일 · {formatDate(date)}</strong>
        <p>
          {!gap
            ? "내일은 비는 시간이 없어요."
            : center.coversAll
              ? `비는 시간 ${formatTime(gap.from)} ~ ${formatTime(gap.to)}을 모두 맡길 수 있어요.`
              : `비는 시간 ${formatTime(gap.from)} ~ ${formatTime(gap.to)} 가운데 일부만 맡길 수 있어요.`}
        </p>
      </section>
      <a className="p-link" href={center.placeUrl ?? `https://map.kakao.com/link/search/${encodeURIComponent(center.name)}`} target="_blank" rel="noreferrer">
        카카오맵에서 위치 보기
      </a>
      {photo?.source && (
        <p className="p-desc">
          사진 출처:{" "}
          <a href={photo.source} target="_blank" rel="noreferrer">
            {photo.site}
          </a>
        </p>
      )}
      <div className="p-bottom">
        {requested ? (
          <Link className="p-button is-dark" href="/parent/care#requests">
            신청한 내역 보기
          </Link>
        ) : (
          <Link className="p-button" href={`/parent/care/${encodeURIComponent(center.id)}/apply`}>
            이용 신청
          </Link>
        )}
      </div>
    </main>
  );
}
