"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowIcon } from "@/components/common/Icons";
import SubHeader from "@/components/parent/SubHeader";
import { formatDate, formatTime } from "@/lib/format";
import { SAMPLE_NOTICE, schoolDay, scheduleStore } from "@/lib/schedule";
import type { Minute } from "@/lib/types";

const [EARLIEST, LATEST] = [11 * 60, 18 * 60];

/** 하교 시각으로 볼 수 있는 시각만 받는다 */
function toMinute(time: string): Minute | null {
  if (!/^\d{2}:\d{2}$/.test(time)) return null;
  const minute = Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
  return minute >= EARLIEST && minute <= LATEST ? minute : null;
}

export default function ScheduleCheckPage() {
  const router = useRouter();
  const [minutes, setMinutes] = useState<Record<string, Minute | null>>(() => Object.fromEntries(SAMPLE_NOTICE.map((c) => [c.id, c.minute])));
  const [failed, setFailed] = useState(false);
  const ready = SAMPLE_NOTICE.filter((c) => minutes[c.id] !== null);

  function save() {
    const changes = { ...scheduleStore.get().changes };
    for (const c of ready) changes[c.date] = { minute: minutes[c.id]!, reason: c.minute === null ? "보호자가 정함" : "단축수업 · 확인함" };
    if (scheduleStore.set({ changes })) router.push("/parent/schedule");
    else setFailed(true);
  }

  return (
    <main className="p-page is-sub">
      <SubHeader title="바뀐 일정 확인" back="/parent/schedule" />
      <div>
        <h2 className="p-title">이렇게 바뀌는 게 맞나요?</h2>
        <p className="p-desc">
          지금은 예시 통신문의 결과예요.
          <br />
          확인해야 일정에 들어가요.
        </p>
      </div>
      <ul className="p-changes">
        {SAMPLE_NOTICE.map((c) => (
          <li key={c.id} data-check={c.minute === null}>
            <h3>
              {formatDate(c.date)}
              {c.minute === null && <span>확인 필요</span>}
            </h3>
            {c.minute !== null && (
              <p className="p-changes__time">
                <s>{formatTime(schoolDay(c.date, {})!.minute)}</s>
                <ArrowIcon />
                <b>{formatTime(c.minute)}</b>
              </p>
            )}
            <p>{c.reason}</p>
            {c.minute === null && (
              <label className="p-field">
                하교 시각
                <input type="time" min={formatTime(EARLIEST)} max={formatTime(LATEST)} onChange={(e) => setMinutes({ ...minutes, [c.id]: toMinute(e.target.value) })} />
              </label>
            )}
          </li>
        ))}
      </ul>
      <p className="p-desc">
        시각은 {formatTime(EARLIEST)}부터 {formatTime(LATEST)} 사이로 정해요.
      </p>
      {failed && (
        <p className="p-notice" role="alert">
          저장하지 못했어요. 다시 해 주세요.
        </p>
      )}
      <div className="p-bottom">
        <button type="button" className="p-text-button" onClick={() => router.push("/parent/schedule")}>
          반영하지 않기
        </button>
        <button type="button" className="p-button" onClick={save}>
          {ready.length < SAMPLE_NOTICE.length ? `${ready.length}건만 일정에 넣기` : "일정에 넣기"}
        </button>
      </div>
    </main>
  );
}
