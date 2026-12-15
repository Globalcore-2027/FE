"use client";

import { CheckIcon, PhoneIcon } from "@/components/common/Icons";
import { describeToday } from "@/components/parent/describe";
import TripTimeline from "@/components/parent/TripTimeline";
import { formatDate, formatTime, josa } from "@/lib/format";
import { useToday } from "@/lib/hooks";

export default function ParentTodayPage() {
  const { today, error } = useToday();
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
  return (
    <main className="p-page" data-tone={copy.tone}>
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
        {/* 아이 번호는 가족 연결을 만들 때 넣는다. 그 전에는 전화 앱만 연다 */}
        <a className="p-button is-dark" href="tel:">
          <PhoneIcon />
          {josa(today.child.name, "이", "")}에게 전화
        </a>
      </section>

      <section aria-labelledby="trip-title">
        <h2 id="trip-title" className="p-section">
          오늘 하굣길
        </h2>
        <TripTimeline trip={today.trip} />
      </section>
    </main>
  );
}
