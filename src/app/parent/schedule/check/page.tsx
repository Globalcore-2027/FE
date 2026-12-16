"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowIcon } from "@/components/common/Icons";
import SubHeader from "@/components/parent/SubHeader";
import { formatDate, formatTime } from "@/lib/format";
import { noticeStore } from "@/lib/notice";
import { EARLIEST, LATEST, schoolDay, scheduleStore, toMinute } from "@/lib/schedule";
import type { Minute } from "@/lib/types";
import { useStore } from "@/lib/useStore";

export default function ScheduleCheckPage() {
  const router = useRouter();
  const { changes: found, isSample } = useStore(noticeStore);
  /** 보호자가 정한 시각. 통신문에 시각이 없을 때만 쓴다 */
  const [typed, setTyped] = useState<Record<string, Minute | null>>({});
  const [failed, setFailed] = useState(false);
  const minuteOf = (c: (typeof found)[number]) => c.minute ?? typed[c.id] ?? null;
  const ready = found.filter((c) => minuteOf(c) !== null);

  function save() {
    const changes = { ...scheduleStore.get().changes };
    for (const c of ready) changes[c.date] = { minute: minuteOf(c)!, reason: c.reason || "통신문에서 확인함" };
    if (scheduleStore.set({ changes })) router.push("/parent/schedule");
    else setFailed(true);
  }

  return (
    <main className="p-page is-sub">
      <SubHeader title="바뀐 일정 확인" back="/parent/schedule" />
      <div>
        <h2 className="p-title">이렇게 바뀌는 게 맞나요?</h2>
        <p className="p-desc">
          {isSample ? "지금은 예시 통신문의 결과예요." : "AI가 읽은 내용이라 틀릴 수 있어요."}
          <br />
          통신문과 비교한 뒤 일정에 넣어 주세요.
        </p>
      </div>
      <ul className="p-changes">
        {found.map((c) => (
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
            <p>
              {c.reason}
              <br />「{c.quote}」
            </p>
            {c.minute === null && (
              <label className="p-field">
                하교 시각
                <input type="time" min={formatTime(EARLIEST)} max={formatTime(LATEST)} onChange={(e) => setTyped({ ...typed, [c.id]: toMinute(e.target.value) })} />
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
        <button type="button" className="p-button" disabled={ready.length === 0} onClick={save}>
          {ready.length > 0 && ready.length < found.length ? `${ready.length}건만 일정에 넣기` : "일정에 넣기"}
        </button>
      </div>
    </main>
  );
}
