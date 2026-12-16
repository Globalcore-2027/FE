"use client";

import Link from "next/link";
import { CheckIcon, ForwardIcon, PhoneIcon } from "@/components/common/Icons";
import { describeToday } from "@/components/parent/describe";
import TripTimeline from "@/components/parent/TripTimeline";
import { formatDate, formatTime, josa } from "@/lib/format";
import { useToday } from "@/lib/hooks";
import { hasFailed, sentStore } from "@/lib/kakao";
import { addDays, schoolDay, scheduleStore } from "@/lib/schedule";
import { settingsStore } from "@/lib/settings";
import { useStore } from "@/lib/useStore";

export default function ParentTodayPage() {
  const { today, error } = useToday();
  const { childPhone } = useStore(settingsStore);
  const { records } = useStore(sentStore);
  const { changes } = useStore(scheduleStore);
  if (!today) {
    return (
      <main className="p-page">
        <p className="p-sub" role="status">
          {error ? error.message : "불러오고 있어요"}
        </p>
      </main>
    );
  }

  const copy = describeToday(today);
  const tomorrow = schoolDay(addDays(today.clock.date, 1), changes);
  return (
    <main className="p-page is-tab" data-tone={copy.tone}>
      <header>
        <p className="p-sub">
          {formatDate(today.clock.date)}
          {today.dismissal && ` · ${formatTime(today.dismissal.minute)} 하교`}
        </p>
        <h1 className="p-title">{copy.title}</h1>
      </header>

      {error && (
        <p className="p-notice" role="alert">
          연결이 끊겨 마지막으로 받은 내용이에요.
        </p>
      )}

      {hasFailed(records) && (
        <p className="p-notice" role="alert">
          카카오톡을 보내지 못했어요. <Link href="/parent/me/kakao">연결 확인하기</Link>
        </p>
      )}

      <section className="p-hero" aria-live="polite">
        <div className="p-hero__head">
          <span>{copy.label}</span>
          <span className="p-chip">{copy.chip}</span>
        </div>
        <p className="p-title">
          {copy.message[0]}
          <br />
          {copy.message[1]}
        </p>
        {copy.lastPass && (
          <span className="p-chip is-check">
            <CheckIcon />
            {copy.lastPass}
          </span>
        )}
        {childPhone ? (
          <a className="p-button is-dark" href={`tel:${childPhone}`}>
            <PhoneIcon />
            {josa(today.child.name, "이", "")}에게 전화
          </a>
        ) : (
          <Link className="p-button is-dark" href="/parent/me">
            <PhoneIcon />
            아이 전화번호 적기
          </Link>
        )}
      </section>

      <section aria-labelledby="trip-title">
        <h2 id="trip-title" className="p-section">
          오늘 하굣길
        </h2>
        <TripTimeline trip={today.trip} />
      </section>

      {/* 걷는 중에는 하굣길만 보여 준다 */}
      {(today.trip.status === "BEFORE" || today.trip.status === "ARRIVED") && tomorrow && (
        <section aria-labelledby="tomorrow-title">
          <h2 id="tomorrow-title" className="p-section">
            내일 일정
          </h2>
          <Link className="p-next" href="/parent/care">
            <span>
              <strong>
                {tomorrow.change ? "하교 시각이 바뀌어요 · " : ""}
                {formatTime(tomorrow.minute)} 하교
              </strong>
              <small>비는 시간에 갈 수 있는 돌봄 보기</small>
            </span>
            <ForwardIcon />
          </Link>
        </section>
      )}
    </main>
  );
}
