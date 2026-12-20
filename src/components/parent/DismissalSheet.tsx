"use client";

import { useEffect, useRef, useState } from "react";
import { CheckIcon, CloseIcon } from "@/components/common/Icons";
import { formatDate, formatTime } from "@/lib/format";
import { baseMinute, DISMISSAL_REASONS, EARLIEST, LATEST, resetDismissal, setDismissal, toMinute } from "@/lib/schedule";
import type { Minute } from "@/lib/types";

/** 바텀시트 바깥을 누르면 닫는다. closedby를 모르는 Safari를 위한 것이다 */
function closeOutside(e: React.MouseEvent<HTMLDialogElement>) {
  if (e.target !== e.currentTarget) return;
  const r = e.currentTarget.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) e.currentTarget.close();
}

interface Props {
  /** 고칠 날. null이면 시트를 닫는다 */
  date: string | null;
  minute: Minute;
  reason: string | null;
  onClose: () => void;
}

/** 그날 하교 시각을 보호자가 직접 고치는 바텀시트 */
export default function DismissalSheet({ date, minute, reason, onClose }: Props) {
  const sheet = useRef<HTMLDialogElement>(null);
  const [time, setTime] = useState(formatTime(minute));
  const [why, setWhy] = useState<string>(reason ?? DISMISSAL_REASONS[0]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (date && !sheet.current?.open) sheet.current?.showModal();
  }, [date]);

  if (!date) return null;
  const picked = toMinute(time);
  const base = baseMinute(date);

  function done(saved: boolean) {
    if (!saved) return setFailed(true);
    sheet.current?.close();
  }

  return (
    <dialog ref={sheet} className="p-sheet" aria-labelledby="dismissal-title" {...({ closedby: "any" } as object)} onClick={closeOutside} onClose={onClose}>
      <div className="p-sheet__head">
        <h1 id="dismissal-title">{formatDate(date)} 하교 시각</h1>
        <button type="button" className="p-icon-button" aria-label="닫기" onClick={() => sheet.current?.close()}>
          <CloseIcon />
        </button>
      </div>
      <div className="p-lines">
        <label>
          하교 시각
          <input type="time" min={formatTime(EARLIEST)} max={formatTime(LATEST)} value={time} onChange={(e) => setTime(e.target.value)} autoFocus />
        </label>
      </div>
      <p className="p-group p-sheet__label">바뀐 이유</p>
      <ul className="p-sheet__options">
        {DISMISSAL_REASONS.map((r) => (
          <li key={r}>
            <button type="button" aria-pressed={why === r} onClick={() => setWhy(r)}>
              {r}
              <span className="p-radio" aria-hidden="true">
                <CheckIcon />
              </span>
            </button>
          </li>
        ))}
      </ul>
      {picked === null && <p className="p-notice">하교 시각은 {formatTime(EARLIEST)}부터 {formatTime(LATEST)} 사이로 정해 주세요.</p>}
      {failed && (
        <p className="p-notice" role="alert">
          이 브라우저에 저장할 수 없어요. 일반 창에서 열어 주세요.
        </p>
      )}
      <div className="p-done__actions">
        <button type="button" className="p-button is-line" disabled={reason === null} onClick={() => done(resetDismissal(date))}>
          {base !== null ? `원래대로 ${formatTime(base)}` : "원래대로"}
        </button>
        <button type="button" className="p-button" disabled={picked === null} onClick={() => picked !== null && done(setDismissal(date, picked, why))}>
          저장
        </button>
      </div>
    </dialog>
  );
}
