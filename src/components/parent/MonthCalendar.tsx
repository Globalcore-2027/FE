"use client";

import { useState } from "react";
import { BackIcon, ForwardIcon } from "@/components/common/Icons";
import { monthCells, reasonTag, schoolDay } from "@/lib/schedule";
import type { Minute } from "@/lib/types";

const DAYS = ["일", "월", "화", "수", "목", "금", "토"];

interface Props {
  today: string;
  changes: Record<string, { minute: Minute; reason: string }>;
  /** 수업이 있는 날을 눌렀을 때 */
  onPick: (date: string) => void;
}

/** 한 달 전체 하교 달력. 바뀐 날은 숫자 아래에 이유를 짧게 붙인다 */
export default function MonthCalendar({ today, changes, onPick }: Props) {
  const [offset, setOffset] = useState(0);
  const base = new Date(Date.UTC(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1 + offset, 1));
  const year = base.getUTCFullYear();
  const month = base.getUTCMonth() + 1;
  const cells = monthCells(year, month);

  return (
    <div className="p-month">
      <div className="p-week__head">
        <button type="button" className="p-icon-button" aria-label="지난달" onClick={() => setOffset(offset - 1)}>
          <BackIcon />
        </button>
        <strong aria-live="polite">
          {year}년 {month}월
        </strong>
        <button type="button" className="p-icon-button" aria-label="다음 달" onClick={() => setOffset(offset + 1)}>
          <ForwardIcon />
        </button>
      </div>
      <ol className="p-month__days" aria-hidden="true">
        {DAYS.map((d) => (
          <li key={d}>{d}</li>
        ))}
      </ol>
      <ol className="p-month__grid">
        {cells.map((date, i) => {
          if (!date) return <li key={`empty-${i}`} />;
          const school = schoolDay(date, changes) !== null;
          const change = changes[date];
          const label = `${Number(date.slice(5, 7))}월 ${Number(date.slice(8))}일${change ? `, ${change.reason}` : ""}`;
          return (
            <li key={date} data-off={!school} data-changed={Boolean(change)} aria-current={date === today ? "date" : undefined}>
              <button type="button" disabled={!school} aria-label={school ? `${label}, 하교 시각 고치기` : label} onClick={() => onPick(date)}>
                <b>{Number(date.slice(8))}</b>
                {change && <span className="p-month__tag">{reasonTag(change.reason)}</span>}
              </button>
            </li>
          );
        })}
      </ol>
      <div className="p-month__legend">
        <span>
          <i className="is-today" aria-hidden="true" />
          오늘
        </span>
        <span>
          <span className="p-month__tag">현장체험</span>
          하교 시각이 바뀐 날
        </span>
      </div>
    </div>
  );
}
