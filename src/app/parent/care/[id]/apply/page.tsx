"use client";

import { useParams, useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { CheckIcon, CloseIcon, DownIcon, PhoneIcon } from "@/components/common/Icons";
import SubHeader from "@/components/parent/SubHeader";
import { careStore, REQUEST_TYPES, type RequestType } from "@/lib/care";
import { useToday } from "@/lib/hooks";
import { DISTRICT } from "@/lib/route";
import { addDays } from "@/lib/schedule";
import { settingsStore, toPhone } from "@/lib/settings";
import { useAllCenters } from "@/lib/useCenters";
import { useStore } from "@/lib/useStore";

const isPhone = (text: string) => /^0\d{8,10}$/.test(text);

function closeOutside(e: React.MouseEvent<HTMLDialogElement>) {
  if (e.target !== e.currentTarget) return;
  const r = e.currentTarget.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) e.currentTarget.close();
}

/** 보호자가 기관에 하루 이용을 신청한다. 시연 단계라 이 기기에만 남긴다 */
export default function CareApplyPage() {
  const id = decodeURIComponent(useParams<{ id: string }>().id);
  const router = useRouter();
  const { today } = useToday();
  const { parentPhone } = useStore(settingsStore);
  const loaded = useAllCenters(DISTRICT);
  const sheet = useRef<HTMLDialogElement>(null);
  const [guardian, setGuardian] = useState("");
  const [phone, setPhone] = useState<string | null>(null);
  const [date, setDate] = useState<string | null>(null);
  const [type, setType] = useState<RequestType | null>(null);
  const [memo, setMemo] = useState("");
  const [failed, setFailed] = useState(false);
  if (!today || !loaded) return <main className="p-page is-sub" aria-busy="true" />;

  const center = loaded.centers.find((c) => c.id === id);
  const back = `/parent/care/${encodeURIComponent(id)}`;
  const tel = phone ?? parentPhone;
  const day = date ?? addDays(today.clock.date, 1);
  const ready = center && guardian.trim() && isPhone(tel) && day >= today.clock.date && type;

  function choose(next: RequestType) {
    setType(next);
    sheet.current?.close();
  }

  function submit() {
    if (!center || !ready) return;
    const request = { id: `r${Date.now().toString(36)}`, centerId: center.id, centerName: center.name, date: day, type, guardian: guardian.trim(), phone: tel, memo: memo.trim(), createdAt: new Date().toISOString() };
    if (careStore.set({ requests: [request, ...careStore.get().requests] })) router.replace(`/parent/care/done?id=${request.id}`);
    else setFailed(true);
  }

  return (
    <main className="p-page is-sub">
      <SubHeader title="이용 신청" back={back} />
      <h2 className="p-title">{center?.name ?? "기관을 찾지 못했어요"}</h2>
      <section className="p-guide" aria-label="신청 안내">
        <PhoneIcon />
        <div>
          <strong>하루 이용 신청 안내</strong>
          <p>
            기관이 신청을 확인한 뒤 연락처로 연락해요.
            <br />
            지금은 시연용이라 기관에 실제로 전달되지 않아요.
          </p>
        </div>
      </section>
      <div className="p-lines">
        <label>
          보호자 이름
          <input type="text" autoComplete="name" maxLength={10} placeholder="이름을 적어 주세요" value={guardian} onChange={(e) => setGuardian(e.target.value)} />
        </label>
        <label>
          연락처
          <input type="tel" inputMode="tel" autoComplete="tel" placeholder="010-0000-0000" value={tel} onChange={(e) => setPhone(toPhone(e.target.value))} />
        </label>
        <label>
          이용 날짜
          <input type="date" min={today.clock.date} value={day} onChange={(e) => setDate(e.target.value)} />
        </label>
        <div className="p-lines__pick">
          <span id="type-label">문의 유형</span>
          <button type="button" aria-labelledby="type-label" aria-haspopup="dialog" onClick={() => sheet.current?.showModal()}>
            <span data-empty={!type}>{type ?? "문의 유형을 골라 주세요"}</span>
            <DownIcon />
          </button>
        </div>
        <label>
          남길 말 (선택)
          <textarea rows={3} maxLength={100} placeholder="아이 이름은 적지 말아 주세요" value={memo} onChange={(e) => setMemo(e.target.value)} />
        </label>
      </div>
      {/* closedby를 모르는 Safari에서도 바깥을 누르면 닫는다 */}
      <dialog ref={sheet} className="p-sheet" aria-labelledby="sheet-title" {...({ closedby: "any" } as object)} onClick={closeOutside}>
        <div className="p-sheet__head">
          <h1 id="sheet-title">문의 유형</h1>
          <button type="button" className="p-icon-button" aria-label="닫기" onClick={() => sheet.current?.close()}>
            <CloseIcon />
          </button>
        </div>
        <ul className="p-sheet__options">
          {REQUEST_TYPES.map((t) => (
            <li key={t}>
              <button type="button" aria-pressed={type === t} onClick={() => choose(t)} autoFocus={type === t}>
                {t}
                <span className="p-radio" aria-hidden="true">
                  <CheckIcon />
                </span>
              </button>
            </li>
          ))}
        </ul>
      </dialog>
      {failed && (
        <p className="p-notice" role="alert">
          이 브라우저에 저장할 수 없어요. 일반 창에서 열어 주세요.
        </p>
      )}
      <button type="button" className="p-button is-bottom" disabled={!ready} onClick={submit}>
        신청하기
      </button>
    </main>
  );
}
