"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  BackIcon,
  CameraIcon,
  DownIcon,
  ForwardIcon,
  UpIcon,
} from "@/components/common/Icons";
import DismissalSheet from "@/components/parent/DismissalSheet";
import MonthCalendar from "@/components/parent/MonthCalendar";
import SubHeader from "@/components/parent/SubHeader";
import { formatTime } from "@/lib/format";
import { useToday } from "@/lib/hooks";
import { readNotice } from "@/lib/notice";
import {
  addDays,
  reasonTag,
  schoolDay,
  scheduleStore,
  weekStart,
} from "@/lib/schedule";
import { useStore } from "@/lib/useStore";

const DAYS = ["일", "월", "화", "수", "목", "금", "토"];
const dayOf = (date: string) => Number(date.slice(8));
const monthOf = (date: string) => Number(date.slice(5, 7));

export default function SchedulePage() {
  const router = useRouter();
  const { today } = useToday();
  const { changes } = useStore(scheduleStore);
  const [weeks, setWeeks] = useState(0);
  const [reading, setReading] = useState(false);
  const [problem, setProblem] = useState("");
  /** 하교 시각을 고치는 날 */
  const [editing, setEditing] = useState<string | null>(null);
  /** 한 달 전체를 펼쳐 보는지 */
  const [expanded, setExpanded] = useState(false);
  if (!today) return <main className="p-page is-tab" />;

  const now = today.clock.date;
  const start = addDays(weekStart(now), weeks * 7);
  const dates = DAYS.map((_, i) => addDays(start, i));
  const end = dates[6];

  async function upload(input: HTMLInputElement) {
    const file = input.files?.[0];
    if (!file) return;
    setProblem("");
    setReading(true);
    const message = await readNotice(file, now);
    setReading(false);
    // 같은 사진을 다시 골라도 알아차리게 비운다
    input.value = "";
    if (message) setProblem(message);
    else router.push("/parent/schedule/check");
  }

  return (
    <main className="p-page is-tab">
      <SubHeader title="하교 일정" />
      <section
        className="p-week"
        aria-label={expanded ? "한 달 달력" : "주간 달력"}
      >
        {expanded ? (
          <MonthCalendar today={now} changes={changes} onPick={setEditing} />
        ) : (
          <>
            <div className="p-week__head">
              <button
                type="button"
                className="p-icon-button"
                aria-label="지난주"
                onClick={() => setWeeks(weeks - 1)}
              >
                <BackIcon />
              </button>
              <strong aria-live="polite">
                {monthOf(start)}월 {dayOf(start)}일 ~{" "}
                {monthOf(end) !== monthOf(start) && `${monthOf(end)}월 `}
                {dayOf(end)}일
              </strong>
              <button
                type="button"
                className="p-icon-button"
                aria-label="다음 주"
                onClick={() => setWeeks(weeks + 1)}
              >
                <ForwardIcon />
              </button>
            </div>
            <ol>
              {dates.map((date, i) => (
                <li
                  key={date}
                  data-off={schoolDay(date, changes) === null}
                  data-changed={changes[date] !== undefined}
                  aria-current={date === now ? "date" : undefined}
                >
                  {DAYS[i]}
                  <b>{dayOf(date)}</b>
                  {changes[date] && (
                    <span className="p-month__tag">
                      {reasonTag(changes[date].reason)}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </>
        )}
        <button
          type="button"
          className="p-week__toggle"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? "접기" : "전체 보기"}
          {expanded ? <UpIcon /> : <DownIcon />}
        </button>
      </section>
      <section>
        <h2 className="p-section">
          {weeks === 0 ? "이번 주 하교 시각" : "하교 시각"}
        </h2>
        <p className="p-desc">시각을 누르면 그날만 바꿀 수 있어요.</p>
        <ul className="p-list">
          {dates.map((date, i) => {
            const day = schoolDay(date, changes);
            if (!day) return null;
            return (
              <li key={date}>
                <button
                  type="button"
                  className="p-row p-row--edit"
                  data-changed={day.change !== null}
                  aria-label={`${DAYS[i]}요일 하교 시각 ${formatTime(day.minute)}, 고치기`}
                  onClick={() => setEditing(date)}
                >
                  <span className="p-row__day">{DAYS[i]}</span>
                  <span className="p-row__note is-left">
                    {day.change ??
                      `${date === now ? "오늘 · " : ""}${day.lesson}`}
                  </span>
                  <b>{formatTime(day.minute)}</b>
                  <ForwardIcon />
                </button>
              </li>
            );
          })}
        </ul>
      </section>
      {editing && (
        <DismissalSheet
          key={editing}
          date={editing}
          minute={schoolDay(editing, changes)?.minute ?? 0}
          reason={changes[editing]?.reason ?? null}
          onClose={() => setEditing(null)}
        />
      )}
      {problem && (
        <p className="p-notice" role="alert">
          {problem}
        </p>
      )}
      <div>
        <label className="p-button is-dark p-file" aria-busy={reading}>
          <CameraIcon />
          <span aria-live="polite">
            {reading ? "통신문을 읽고 있어요" : "가정통신문 사진 올리기"}
          </span>
          <input
            type="file"
            accept="image/*"
            disabled={reading}
            onChange={(e) => void upload(e.target)}
          />
        </label>
        <p className="p-desc">
          사진은 OpenAI로 보내 읽어요. 여기에는 저장하지 않아요.
          <br />
          아이 이름이 보이면 가리고 찍어 주세요.
        </p>
      </div>
    </main>
  );
}
